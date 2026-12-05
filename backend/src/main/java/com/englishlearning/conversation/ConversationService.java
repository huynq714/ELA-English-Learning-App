package com.englishlearning.conversation;

import org.springframework.stereotype.Service;
import java.util.*;
import java.util.concurrent.Semaphore;
import java.security.MessageDigest;
import static com.englishlearning.conversation.ConversationData.*;

@Service
class ConversationService {
    private final ConversationRepository repository;private final ConversationProvider provider;
    private final Semaphore capacity=new Semaphore(2);
    ConversationService(ConversationRepository repository,ConversationProvider provider){this.repository=repository;this.provider=provider;}
    Session create(UUID user,Create input){
        if(input.requestId()==null || !Set.of("FREE_TALK","ROLE_PLAY").contains(input.mode()) || !Set.of("A1","A2","B1","B2","C1","C2").contains(input.level()) ||
            (input.mode().equals("ROLE_PLAY") && scenario(input.scenario())==null) || (input.mode().equals("FREE_TALK") && input.scenario()!=null))throw ConversationException.bad("Chế độ, tình huống hoặc trình độ không hợp lệ.");
        return repository.create(user,input);
    }
    Session get(UUID user,UUID id){return repository.transaction(()->repository.get(user,id));}
    List<SessionSummary> list(UUID user){return repository.list(user);}
    TurnResult turn(UUID user,UUID id,UUID requestId,String text,byte[] wav){
        if(requestId==null || (text==null)==(wav==null) || (text!=null && (text.isBlank() || text.length()>4000)))throw ConversationException.bad("Nhập câu tiếng Anh hoặc gửi bản ghi hợp lệ.");
        var fingerprint=fingerprint(text,wav);
        return bounded(()->repository.locked(user,id,s->{
            var old=repository.cached(id,requestId,fingerprint);if(old!=null)return new TurnResult(s,old);
            active(s);
            if(s.validLearnerTurnCount()>=100)throw new ConversationException(409,"AI_TURN_LIMIT","Phiên đã đủ 100 lượt. Hãy kết thúc và tạo phiên mới.");
            var feedback=provider.turn(s,text,wav);validateFeedback(feedback,text);
            repository.append(s,requestId,fingerprint,feedback,wav!=null);
            return new TurnResult(repository.get(user,id),feedback);
        }));
    }
    Session finish(UUID user,UUID id){return bounded(()->repository.locked(user,id,s->{
        if(s.finalReport()!=null)return s;active(s);
        var content=s.validLearnerTurnCount()==0?new ReportContent(List.of("Chưa có lượt luyện tập để nhận xét."),List.of("Hãy thử trả lời trong buổi luyện tiếp theo.")):provider.report(s);
        if(content==null || !validStrings(content.strengths(),1,5) || !validStrings(content.improvements(),0,5))throw ConversationException.malformed();
        var vocabulary=new LinkedHashMap<String,Vocabulary>();
        for(var f:s.feedback())for(var v:f.vocabularySuggestions())vocabulary.putIfAbsent(v.word().strip().toLowerCase(Locale.ROOT),v);
        var report=new Report(content.strengths(),content.improvements(),s.validLearnerTurnCount(),vocabulary.size(),s.feedback().stream().mapToInt(f->f.grammarIssues().size()).sum(),new ArrayList<>(vocabulary.values()));
        repository.finish(s,report);return repository.get(user,id);
    }));}
    private <T> T bounded(java.util.function.Supplier<T> work){
        if(!capacity.tryAcquire())throw new ConversationException(429,"AI_BUSY","AI đang bận. Hãy thử lại sau.");
        try{return work.get();}finally{capacity.release();}
    }
    private static void active(Session s){if(!s.status().equals("ACTIVE"))throw new ConversationException(409,"AI_SESSION_FINISHED","Phiên đã kết thúc.");}
    static void validateFeedback(Feedback f,String text){
        if(f==null)throw ConversationException.malformed();
        if(!f.validTurn() || f.originalSentence()==null || f.originalSentence().isBlank())throw new ConversationException(422,"AI_UNASSESSABLE","Chưa nghe rõ câu tiếng Anh. Hãy nhập hoặc thu lại.");
        if(!validText(f.aiReply(),3000) || !validText(f.originalSentence(),5000) || !validText(f.suggestedSentence(),5000) || !validText(f.explanationVi(),2000) ||
            (text!=null && !text.equals(f.originalSentence())) || f.grammarIssues()==null || f.grammarIssues().size()>20 || f.vocabularySuggestions()==null || f.vocabularySuggestions().size()>10)throw ConversationException.malformed();
        for(var g:f.grammarIssues())if(g==null || !validText(g.original(),1000) || !f.originalSentence().contains(g.original()) || !validText(g.corrected(),1000) || !validText(g.explanationVi(),1000))throw ConversationException.malformed();
        for(var v:f.vocabularySuggestions())if(v==null || !validText(v.word(),100) || !validText(v.meaningVi(),500) || !validText(v.example(),1000))throw ConversationException.malformed();
    }
    private static boolean validText(String s,int max){return s!=null && !s.isBlank() && s.length()<=max;}
    private static boolean validStrings(List<String> values,int min,int max){return values!=null && values.size()>=min && values.size()<=max && values.stream().allMatch(s->validText(s,500));}
    static String fingerprint(String text,byte[] wav){try{
        var digest=MessageDigest.getInstance("SHA-256");digest.update((byte)(wav==null?0:1));
        return HexFormat.of().formatHex(digest.digest(wav==null?text.getBytes(java.nio.charset.StandardCharsets.UTF_8):wav));
    }catch(Exception e){throw new IllegalStateException(e);}}
}
