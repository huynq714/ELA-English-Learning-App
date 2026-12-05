package com.englishlearning.ipa;

import tools.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;
import java.util.concurrent.Semaphore;

@RestController
@Profile("dev & !prod & !production")
@ConditionalOnProperty(name="ela.ipa.chivox.enabled",havingValue="true")
@RequestMapping("/api/v1/ipa/reference")
public class ChivoxAssessmentController {
    private static final org.slf4j.Logger LOG=org.slf4j.LoggerFactory.getLogger(ChivoxAssessmentController.class);
    private final ChivoxClient client;
    private final IpaAudioNormalizer normalizer;
    private final Semaphore busy=new Semaphore(1);

    @org.springframework.beans.factory.annotation.Autowired
    public ChivoxAssessmentController(ObjectMapper mapper,@Value("${CHIVOX_API_KEY:}") String key) {
        this(new ChivoxClient(mapper,key),new IpaAudioNormalizer());
    }
    ChivoxAssessmentController(ChivoxClient client,IpaAudioNormalizer normalizer) {
        this.client=client;this.normalizer=normalizer;
    }
    @PostMapping(consumes=MediaType.MULTIPART_FORM_DATA_VALUE,params="mode=chivox")
    public Map<String,Object> assess(@AuthenticationPrincipal Jwt jwt,@RequestPart("audio") MultipartFile audio,
            @RequestPart("targetText") String word,@RequestPart("soundId") String soundId) {
        if(jwt==null)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        var target=ChivoxTargets.find(word,soundId);
        if(target==null)
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"CHIVOX_UNSUPPORTED_TARGET");
        if(audio.isEmpty())return ChivoxClient.unavailable("Chưa có bản ghi. Hãy thu lại.");
        if(audio.getSize()>8L*1024*1024)throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,"CHIVOX_AUDIO_TOO_LARGE");
        if(!busy.tryAcquire())throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"CHIVOX_BUSY");
        try {
            var response=new java.util.LinkedHashMap<String,Object>(client.assess(normalizer.normalize(audio.getBytes()),word));
            response.put("soundId",target.soundId());response.put("targetPhoneme",target.targetPhoneme());
            response.put("targetIpa",target.ipa());
            return response;
        } catch(IpaAudioNormalizer.Unassessable e){return ChivoxClient.unavailable(e.getMessage());}
        catch(java.io.IOException e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"CHIVOX_AUDIO_UNREADABLE");}
        finally {busy.release();}
    }
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String,String>> failure(ResponseStatusException e) {
        var reason=e.getReason();var code=reason!=null && reason.startsWith("CHIVOX_")?reason:"CHIVOX_REQUEST_FAILED";
        LOG.warn("IPA assessment rejected: code={} HTTP={}",code,e.getStatusCode().value());
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("code",code,"message",code));
    }
}
