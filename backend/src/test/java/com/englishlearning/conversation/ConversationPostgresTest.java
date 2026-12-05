package com.englishlearning.conversation;

import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.*;
import tools.jackson.databind.ObjectMapper;
import java.util.*;
import java.util.concurrent.*;
import static org.junit.jupiter.api.Assertions.*;
import static com.englishlearning.conversation.ConversationData.*;

/** Actual isolated PostgreSQL; injected AI fixtures are explicitly not live AI. */
@EnabledIfEnvironmentVariable(named="ELA_AI_TEST_JDBC",matches="jdbc:postgresql://127\\.0\\.0\\.1:55439/postgres")
class ConversationPostgresTest {
    JdbcTemplate jdbc;ConversationRepository repo;ConversationService service;FakeProvider provider;UUID user,other;
    static class FakeProvider implements ConversationProvider {
        int calls;boolean fail;public boolean configured(){return true;}
        public Feedback turn(Session s,String text,byte[] audio){calls++;if(fail)throw new ConversationException(503,"AI_QUOTA_LIMIT","fixture");return ConversationTest.feedback(text);}
        public ReportContent report(Session s){if(fail)throw ConversationException.malformed();return new ReportContent(List.of("Fixture strength"),List.of("Fixture improvement"));}
    }
    @BeforeEach void setup(){
        var ds=new DriverManagerDataSource(System.getenv("ELA_AI_TEST_JDBC"),"ela_ai_test","");jdbc=new JdbcTemplate(ds);
        repo=new ConversationRepository(jdbc,new ObjectMapper(),new DataSourceTransactionManager(ds));provider=new FakeProvider();service=new ConversationService(repo,provider);
        user=addUser();other=addUser();
    }
    UUID addUser(){var id=UUID.randomUUID();jdbc.update("INSERT INTO users(id,email,password_hash,display_name) VALUES(?,?,?,?)",id,"ai-test-"+id+"@example.test","not-a-login-hash","Isolated fixture");return id;}
    Session create(){return service.create(user,new Create(UUID.randomUUID(),"FREE_TALK",null,"A2"));}
    @AfterEach void cleanup(){jdbc.update("DELETE FROM users WHERE id IN (?,?)",user,other);}
    @Test void savesAndRestoresAfterNewRepositoryInstance(){var s=create();service.turn(user,s.id(),UUID.randomUUID(),"I like tea.",null);var fresh=new ConversationRepository(jdbc,new ObjectMapper(),new DataSourceTransactionManager(jdbc.getDataSource()));var restored=fresh.get(user,s.id());assertEquals(1,restored.validLearnerTurnCount());assertEquals(List.of("ai","user","ai"),restored.history().stream().map(Message::role).toList());assertEquals(1,restored.feedback().size());}
    @Test void otherUserCannotReadWriteOrFinish(){var s=create();assertEquals(404,assertThrows(ConversationException.class,()->service.get(other,s.id())).status);assertThrows(ConversationException.class,()->service.turn(other,s.id(),UUID.randomUUID(),"hello",null));assertThrows(ConversationException.class,()->service.finish(other,s.id()));assertEquals(0,provider.calls);}
    @Test void duplicateTurnDoesNotCallProviderOrIncrementTwice(){var s=create();var request=UUID.randomUUID();service.turn(user,s.id(),request,"I like tea.",null);service.turn(user,s.id(),request,"I like tea.",null);assertEquals(1,provider.calls);assertEquals(1,service.get(user,s.id()).validLearnerTurnCount());assertEquals(409,assertThrows(ConversationException.class,()->service.turn(user,s.id(),request,"different",null)).status);}
    @Test void createIsIdempotentAndBoundToOwnerAndContent(){var id=UUID.randomUUID();var input=new Create(id,"FREE_TALK",null,"A2");service.create(user,input);service.create(user,input);assertEquals(1,service.list(user).size());assertEquals(409,assertThrows(ConversationException.class,()->service.create(user,new Create(id,"FREE_TALK",null,"B1"))).status);assertEquals(404,assertThrows(ConversationException.class,()->service.create(other,input)).status);}
    @Test void providerFailureRollsBackAndRetryUsesSameRequest(){var s=create();var id=UUID.randomUUID();provider.fail=true;assertThrows(ConversationException.class,()->service.turn(user,s.id(),id,"hello",null));assertEquals(0,service.get(user,s.id()).validLearnerTurnCount());provider.fail=false;service.turn(user,s.id(),id,"hello",null);assertEquals(1,service.get(user,s.id()).validLearnerTurnCount());}
    @Test void failureAfterMessageInsertsRollsBackAllWrites(){var s=create();assertThrows(RuntimeException.class,()->repo.locked(user,s.id(),state->{repo.append(state,null,"fingerprint",ConversationTest.feedback("hello"),false);return state;}));var restored=service.get(user,s.id());assertEquals(1,restored.history().size());assertEquals(0,restored.validLearnerTurnCount());assertTrue(restored.feedback().isEmpty());}
    @Test void fourTurnsIncompleteFiveTurnsCompletedAndReportCountsAreDerived(){for(int count:List.of(4,5)){var s=create();for(int i=0;i<count;i++)service.turn(user,s.id(),UUID.randomUUID(),"I like tea.",null);var result=service.finish(user,s.id());assertEquals(count==5?"COMPLETED":"INCOMPLETE",result.status());assertEquals(count,result.finalReport().turnCount());assertEquals(1,result.finalReport().vocabularyCount());assertEquals(0,result.finalReport().issueCount());assertEquals(result,service.finish(user,s.id()));assertThrows(ConversationException.class,()->service.turn(user,s.id(),UUID.randomUUID(),"again",null));}}
    @Test void reportFailureKeepsSessionActive(){var s=create();service.turn(user,s.id(),UUID.randomUUID(),"Hello.",null);provider.fail=true;assertThrows(ConversationException.class,()->service.finish(user,s.id()));assertEquals("ACTIVE",service.get(user,s.id()).status());assertNull(service.get(user,s.id()).finalReport());}
    @Test void invalidOrEmptySessionDoesNotInventFeedback(){var s=create();var finished=service.finish(user,s.id());assertEquals("INCOMPLETE",finished.status());assertEquals(0,provider.calls);assertEquals(0,finished.finalReport().turnCount());}
    @Test void roleplayReusesExistingSchemaWithoutAlterOrDuplicateScenario(){var s=service.create(user,new Create(UUID.randomUUID(),"ROLE_PLAY","travel","B1"));assertEquals("Travel",s.title());assertEquals("travel",s.scenario());assertThrows(ConversationException.class,()->service.create(user,new Create(UUID.randomUUID(),"ROLE_PLAY","invalid","A2")));}
    @Test void concurrentSessionLockRejectsInsteadOfDuplicatingTurns() throws Exception {
        var s=create();var started=new CountDownLatch(1);var release=new CountDownLatch(1);var pool=Executors.newSingleThreadExecutor();
        var locked=pool.submit(()->repo.locked(user,s.id(),state->{started.countDown();try{release.await(5,TimeUnit.SECONDS);}catch(InterruptedException e){Thread.currentThread().interrupt();}return state;}));
        try{assertTrue(started.await(3,TimeUnit.SECONDS));assertEquals(409,assertThrows(ConversationException.class,()->service.turn(user,s.id(),UUID.randomUUID(),"Hello",null)).status);assertEquals(0,provider.calls);}finally{release.countDown();locked.get(5,TimeUnit.SECONDS);pool.shutdownNow();}
    }
}
