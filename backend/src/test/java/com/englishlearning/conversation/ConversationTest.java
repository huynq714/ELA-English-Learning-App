package com.englishlearning.conversation;

import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static com.englishlearning.conversation.ConversationData.*;

/** Contract fixtures prove rules, never Gemini accuracy. */
class ConversationTest {
    static Feedback feedback(String text){return new Feedback("What would you like to do next?",text,text,"Câu của bạn rõ nghĩa.",List.of(),List.of(new Vocabulary("practice","luyện tập","I practice English.")),true);}
    @Test void acceptsCorrectTextWithoutInventingErrors(){assertDoesNotThrow(()->ConversationService.validateFeedback(feedback("I like tea."),"I like tea."));}
    @Test void providerCannotRewriteTheOriginalText(){assertThrows(ConversationException.class,()->ConversationService.validateFeedback(feedback("I like tea."),"I like coffee."));}
    @Test void silenceIsUnassessableNotACountedTurn(){var f=new Feedback("","","","Không nghe rõ.",List.of(),List.of(),false);assertEquals("AI_UNASSESSABLE",assertThrows(ConversationException.class,()->ConversationService.validateFeedback(f,null)).code);}
    @Test void unrelatedGrammarErrorIsRejected(){var f=new Feedback("Reply","I like tea.","I like tea.","Gợi ý.",List.of(new Grammar("missing words","correction","reason")),List.of(),true);assertThrows(ConversationException.class,()->ConversationService.validateFeedback(f,"I like tea."));}
    @Test void nullArraysOrExcessiveOutputNeverGetSaved(){var f=new Feedback("Reply","hello","Hello.","Gợi ý",null,List.of(),true);assertThrows(ConversationException.class,()->ConversationService.validateFeedback(f,"hello"));}
    @Test void silenceAndCorruptDurationsAreRejectedBeforeAI(){assertThrows(ConversationException.class,()->ConversationAudio.checkPcm(new byte[32000]));assertThrows(ConversationException.class,()->ConversationAudio.checkPcm(new byte[]{1,2,3}));assertThrows(ConversationException.class,()->ConversationAudio.checkPcm(new byte[1920002]));}
    @Test void clippedAudioIsRejected(){var bytes=new byte[32000];Arrays.fill(bytes,(byte)127);assertThrows(ConversationException.class,()->ConversationAudio.checkPcm(bytes));}
    @Test void requestFingerprintsBindModeAndPayload(){assertNotEquals(ConversationService.fingerprint("abc",null),ConversationService.fingerprint(null,"abc".getBytes()));assertEquals(ConversationService.fingerprint("abc",null),ConversationService.fingerprint("abc",null));}
    @Test void playlistsCannotCauseDecoderNetworkOrLocalFileFetch(){assertFalse(ConversationAudio.recognized("#EXTM3U\nhttp://127.0.0.1/private.wav".getBytes()));assertFalse(ConversationAudio.recognized("file:///C:/private.wav".getBytes()));assertTrue(ConversationAudio.recognized(ConversationAudio.wav(new byte[32000])));}
    @Test void scenarioIdsAreStableAndDistinct(){assertEquals(4,SCENARIOS.stream().map(Scenario::databaseId).distinct().count());assertEquals(scenario("travel").databaseId(),scenario("travel").databaseId());assertNull(scenario("arbitrary"));}
    @Test void missingKeyNeverCallsNetwork(){var p=new GeminiConversationProvider(new tools.jackson.databind.ObjectMapper(),"","gemini-3.1-flash-lite");assertFalse(p.configured());var s=new Session(UUID.randomUUID(),"FREE_TALK",null,"A2","Free Talk",List.of(),List.of(),0,"ACTIVE",null,"");assertEquals("AI_NOT_CONFIGURED",assertThrows(ConversationException.class,()->p.turn(s,"Hello",null)).code);}
}
