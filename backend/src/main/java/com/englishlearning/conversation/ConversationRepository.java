package com.englishlearning.conversation;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.dao.DataAccessException;
import tools.jackson.databind.*;
import java.sql.*;
import java.util.*;
import java.util.function.Function;
import static com.englishlearning.conversation.ConversationData.*;

/** Reuses the week3 conversation tables. Raw microphone audio is never persisted. */
@Repository
class ConversationRepository {
    private final JdbcTemplate jdbc;private final ObjectMapper mapper;private final TransactionTemplate tx;
    ConversationRepository(JdbcTemplate jdbc,ObjectMapper mapper,PlatformTransactionManager manager){this.jdbc=jdbc;this.mapper=mapper;this.tx=new TransactionTemplate(manager);tx.setTimeout(110);tx.setIsolationLevel(org.springframework.transaction.TransactionDefinition.ISOLATION_REPEATABLE_READ);}
    <T> T transaction(java.util.function.Supplier<T> work){
        try{return tx.execute(status->work.get());}
        catch(DataAccessException e){
            Throwable cause=e;while(cause!=null){if(cause instanceof SQLException sql && Set.of("55P03","40001","40P01").contains(sql.getSQLState()))
                throw new ConversationException(409,"AI_SESSION_BUSY","Phiên đang xử lý. Hãy thử lại sau.");cause=cause.getCause();}
            throw new ConversationException(503,"AI_DATABASE_UNAVAILABLE","Chưa truy cập được lịch sử hội thoại. Kiểm tra PostgreSQL và schema hiện có.");
        }
    }
    Session get(UUID user,UUID id){return load(user,id,false);}
    <T> T locked(UUID user,UUID id,Function<Session,T> work){return transaction(()->work.apply(load(user,id,true)));}
    Session create(UUID user,Create input){return transaction(()->{
        if(!Boolean.TRUE.equals(jdbc.queryForObject("SELECT pg_try_advisory_xact_lock(hashtextextended(?,0))",Boolean.class,"ela-ai-create:"+user)))
            throw new ConversationException(409,"AI_SESSION_BUSY","Đang tạo phiên. Hãy thử lại.");
        var existing=jdbc.queryForList("SELECT id FROM conversation_sessions WHERE id=?",input.requestId());
        if(!existing.isEmpty()){
            var old=load(user,input.requestId(),false);
            if(!Objects.equals(old.mode(),input.mode()) || !Objects.equals(old.scenario(),input.scenario()) || !Objects.equals(old.level(),input.level()))
                throw new ConversationException(409,"AI_REQUEST_CONFLICT","Yêu cầu đã được dùng cho nội dung khác.");
            return old;
        }
        if(jdbc.queryForObject("SELECT count(*) FROM conversation_sessions WHERE user_id=? AND status='IN_PROGRESS'",Long.class,user)>=20)
            throw new ConversationException(409,"AI_SESSION_LIMIT","Hãy kết thúc một phiên đang học trước khi tạo thêm.");
        var scenario=scenario(input.scenario());UUID scenarioId=null;
        if(scenario!=null){
            scenarioId=scenario.databaseId();
            jdbc.update("INSERT INTO conversation_scenarios(id,title,description,difficulty,initial_prompt) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
                scenarioId,scenario.title(),scenario.description(),input.level(),scenario.opening());
            if(!Boolean.TRUE.equals(jdbc.queryForObject("SELECT is_active FROM conversation_scenarios WHERE id=?",Boolean.class,scenarioId)))throw ConversationException.bad("Tình huống hiện không khả dụng.");
        }
        var meta=Map.of("elaConversationVersion",1,"level",input.level(),"scenarioKey",input.scenario()==null?"":input.scenario(),
            "title",scenario==null?"Free Talk":scenario.title());
        jdbc.update("INSERT INTO conversation_sessions(id,user_id,scenario_id,mode,report_json) VALUES(?,?,?,?,?::jsonb)",
            input.requestId(),user,scenarioId,input.mode(),json(meta));
        jdbc.update("INSERT INTO conversation_messages(session_id,sender,content) VALUES(?,'AI',?)",input.requestId(),
            scenario==null?"Hi! I'm your English practice partner. How has your day been?":scenario.opening());
        return load(user,input.requestId(),false);
    });}
    List<SessionSummary> list(UUID user){return transaction(()->jdbc.query("SELECT id,status,valid_user_turns,started_at,report_json->>'title' AS title,report_json->>'level' AS level FROM conversation_sessions WHERE user_id=? AND report_json->>'elaConversationVersion'='1' ORDER BY started_at DESC,id LIMIT 30",
        (r,n)->new SessionSummary(r.getObject("id",UUID.class),r.getString("title"),switch(r.getString("status")){case "COMPLETED"->"COMPLETED";case "ABANDONED"->"INCOMPLETE";default->"ACTIVE";},
            r.getString("level"),r.getInt("valid_user_turns"),r.getTimestamp("started_at").toInstant().toString()),user));}
    private Session load(UUID user,UUID id,boolean lock){
        var rows=jdbc.query("SELECT * FROM conversation_sessions WHERE id=? AND user_id=? AND report_json->>'elaConversationVersion'='1'"+(lock?" FOR UPDATE NOWAIT":""),
            (r,n)->{
                var meta=mapper.readTree(r.getString("report_json"));
                return new Session(id,r.getString("mode"),meta.path("scenarioKey").asText().isEmpty()?null:meta.path("scenarioKey").asText(),meta.path("level").asText(),meta.path("title").asText(),
                    List.of(),List.of(),r.getInt("valid_user_turns"),switch(r.getString("status")){case "COMPLETED"->"COMPLETED";case "ABANDONED"->"INCOMPLETE";default->"ACTIVE";},
                    meta.hasNonNull("finalReport")?mapper.treeToValue(meta.path("finalReport"),Report.class):null,r.getTimestamp("started_at").toInstant().toString());
            },id,user);
        if(rows.isEmpty())throw new ConversationException(404,"AI_SESSION_NOT_FOUND","Không tìm thấy phiên hội thoại của bạn.");
        var s=rows.getFirst();
        var history=jdbc.query("SELECT sender,content FROM conversation_messages WHERE session_id=? ORDER BY created_at,id",
            (r,n)->new Message("USER".equals(r.getString(1))?"user":"ai",r.getString(2)),id);
        var feedback=jdbc.query("SELECT f.feedback_json FROM conversation_turn_feedback f JOIN conversation_messages m ON m.id=f.message_id WHERE m.session_id=? AND f.feedback_json->>'elaConversationVersion'='1' ORDER BY m.created_at,m.id",
            (r,n)->mapper.treeToValue(mapper.readTree(r.getString(1)).path("feedback"),Feedback.class),id);
        return new Session(s.id(),s.mode(),s.scenario(),s.level(),s.title(),history,feedback,s.validLearnerTurnCount(),s.status(),s.finalReport(),s.createdAt());
    }
    Feedback cached(UUID id,UUID requestId,String fingerprint){
        var rows=jdbc.query("SELECT f.feedback_json FROM conversation_turn_feedback f JOIN conversation_messages m ON m.id=f.message_id WHERE m.session_id=? AND f.feedback_json->>'requestId'=?",
            (r,n)->mapper.readTree(r.getString(1)),id,requestId.toString());
        if(rows.isEmpty())return null;var row=rows.getFirst();
        if(!fingerprint.equals(row.path("fingerprint").asText()))throw new ConversationException(409,"AI_REQUEST_CONFLICT","Yêu cầu đã được dùng cho nội dung khác.");
        return mapper.treeToValue(row.path("feedback"),Feedback.class);
    }
    void append(Session s,UUID requestId,String fingerprint,Feedback f,boolean voice){
        var messageId=UUID.randomUUID();var now=java.time.Instant.now();
        var last=jdbc.queryForObject("SELECT max(created_at) FROM conversation_messages WHERE session_id=?",Timestamp.class,s.id());
        if(last!=null && !now.isAfter(last.toInstant()))now=last.toInstant().plusNanos(1000);
        jdbc.update("INSERT INTO conversation_messages(id,session_id,sender,content,created_at) VALUES(?,?,'USER',?,?)",messageId,s.id(),f.originalSentence(),Timestamp.from(now));
        jdbc.update("INSERT INTO conversation_messages(session_id,sender,content,created_at) VALUES(?,'AI',?,?)",s.id(),f.aiReply(),Timestamp.from(now.plusNanos(1000)));
        jdbc.update("INSERT INTO conversation_turn_feedback(message_id,grammar_feedback,suggested_reply,feedback_json) VALUES(?,?,?,?::jsonb)",messageId,f.explanationVi(),f.suggestedSentence(),
            json(Map.of("elaConversationVersion",1,"requestId",requestId.toString(),"fingerprint",fingerprint,"feedback",f)));
        jdbc.update("UPDATE conversation_sessions SET valid_user_turns=valid_user_turns+1,input_mode=? WHERE id=?",voice?"VOICE":"TEXT",s.id());
    }
    void finish(Session s,Report report){
        jdbc.update("UPDATE conversation_sessions SET status=?,ended_at=clock_timestamp(),report_json=report_json || ?::jsonb WHERE id=?",
            s.validLearnerTurnCount()>=5?"COMPLETED":"ABANDONED",json(Map.of("finalReport",report)),s.id());
    }
    private String json(Object object){return mapper.writeValueAsString(object);}
}
