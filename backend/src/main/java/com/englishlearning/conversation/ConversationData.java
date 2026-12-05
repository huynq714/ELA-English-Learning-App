package com.englishlearning.conversation;

import jakarta.validation.constraints.*;
import java.util.*;

public final class ConversationData {
    private ConversationData() {}
    public record Scenario(String id,String name,String title,String description,String role,String opening) {
        UUID databaseId(){return UUID.nameUUIDFromBytes(("ela:conversation:"+id).getBytes(java.nio.charset.StandardCharsets.UTF_8));}
    }
    public static final List<Scenario> SCENARIOS=List.of(
        new Scenario("ordering-food","Ordering Food","Ordering at a Restaurant","Gọi món tại nhà hàng","restaurant waiter","Good evening! Welcome to our restaurant. What would you like to order?"),
        new Scenario("job-interview","Job Interview","Job Interview","Trả lời phỏng vấn xin việc","job interviewer","Hello, welcome to your interview. Could you tell me a little about yourself?"),
        new Scenario("travel","Travel","Travel","Giao tiếp khi đi du lịch","travel assistant","Hello! Where would you like to travel, and how can I help you?"),
        new Scenario("shopping","Shopping","Shopping","Hỏi giá và mua sắm","shop assistant","Welcome to our shop! What are you looking for today?"));
    public record Create(@NotNull UUID requestId,@Pattern(regexp="FREE_TALK|ROLE_PLAY") @NotNull String mode,
        String scenario,@Pattern(regexp="A1|A2|B1|B2|C1|C2") @NotNull String level) {}
    public record Turn(@NotNull UUID requestId,@Size(min=1,max=4000) String text) {}
    public record Message(String role,String text) {}
    public record Grammar(String original,String corrected,String explanationVi) {}
    public record Vocabulary(String word,String meaningVi,String example) {}
    public record Feedback(String aiReply,String originalSentence,String suggestedSentence,String explanationVi,
        List<Grammar> grammarIssues,List<Vocabulary> vocabularySuggestions,boolean validTurn) {}
    public record ReportContent(List<String> strengths,List<String> improvements) {}
    public record Report(List<String> strengths,List<String> improvements,int turnCount,int vocabularyCount,int issueCount,List<Vocabulary> vocabulary) {}
    public record Session(UUID id,String mode,String scenario,String level,String title,List<Message> history,
        List<Feedback> feedback,int validLearnerTurnCount,String status,Report finalReport,String createdAt) {}
    public record TurnResult(Session session,Feedback feedback) {}
    public record SessionSummary(UUID id,String title,String status,String level,int validLearnerTurnCount,String createdAt) {}
    public static Scenario scenario(String id){return SCENARIOS.stream().filter(s->s.id().equals(id)).findFirst().orElse(null);}
}
