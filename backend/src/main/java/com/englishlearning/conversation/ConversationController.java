package com.englishlearning.conversation;

import com.englishlearning.auth.AuthService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.multipart.MultipartFile;
import java.util.*;
import static com.englishlearning.conversation.ConversationData.*;

@RestController
@RequestMapping("/api/v1/conversation")
class ConversationController {
    private final AuthService auth;private final ConversationService service;private final ConversationProvider provider;private final ConversationAudio audio;
    ConversationController(AuthService auth,ConversationService service,ConversationProvider provider,ConversationAudio audio){this.auth=auth;this.service=service;this.provider=provider;this.audio=audio;}
    @ModelAttribute void noCache(jakarta.servlet.http.HttpServletResponse response){response.setHeader("Cache-Control","no-store");}
    @GetMapping("/health") Map<String,Object> health(@AuthenticationPrincipal Jwt jwt){auth.requireActiveUser(jwt);return Map.of("provider","Gemini","configured",provider.configured(),"speech","DEVICE_TTS");}
    @GetMapping("/scenarios") List<Scenario> scenarios(@AuthenticationPrincipal Jwt jwt){auth.requireActiveUser(jwt);return SCENARIOS;}
    @GetMapping("/sessions") List<SessionSummary> list(@AuthenticationPrincipal Jwt jwt){return service.list(auth.requireActiveUser(jwt).id());}
    @PostMapping("/sessions") ResponseEntity<Session> create(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody Create body){
        return ResponseEntity.status(201).cacheControl(CacheControl.noStore()).body(service.create(auth.requireActiveUser(jwt).id(),body));
    }
    @GetMapping("/sessions/{id}") Session get(@AuthenticationPrincipal Jwt jwt,@PathVariable UUID id){return service.get(auth.requireActiveUser(jwt).id(),id);}
    @PostMapping("/sessions/{id}/turns") TurnResult turn(@AuthenticationPrincipal Jwt jwt,@PathVariable UUID id,@Valid @RequestBody Turn body){
        return service.turn(auth.requireActiveUser(jwt).id(),id,body.requestId(),body.text(),null);
    }
    @PostMapping(value="/sessions/{id}/audio",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    TurnResult audio(@AuthenticationPrincipal Jwt jwt,@PathVariable UUID id,@RequestPart("audio") MultipartFile file,@RequestPart("requestId") String requestId) throws java.io.IOException {
        var user=auth.requireActiveUser(jwt).id();service.get(user,id);
        UUID request;try{request=UUID.fromString(requestId);}catch(Exception e){throw ConversationException.bad("Mã yêu cầu không hợp lệ.");}
        return service.turn(user,id,request,null,audio.normalize(file.getBytes()));
    }
    @PostMapping("/sessions/{id}/finish") Session finish(@AuthenticationPrincipal Jwt jwt,@PathVariable UUID id){return service.finish(auth.requireActiveUser(jwt).id(),id);}
    @ExceptionHandler(ConversationException.class) ResponseEntity<Map<String,String>> failure(ConversationException e){
        return ResponseEntity.status(e.status).cacheControl(CacheControl.noStore()).body(Map.of("code",e.code,"message",e.getMessage()));
    }
}
