package com.englishlearning.ipa;

import tools.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.net.URI;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.List;

@RestController
@Profile("dev & !prod & !production")
@ConditionalOnProperty(name="ela.ipa.contrast.enabled", havingValue="true")
@RequestMapping("/api/v1/ipa/reference")
public class IpaContrastController {
    private static final Map<String,String> SOUNDS=Map.of("ship","kit","sheep","fleece",
            "day","d","they","dh","rice","r","lice","l");
    private final IpaReferenceController transport;

    public IpaContrastController(ObjectMapper mapper,
            @Value("${ela.ipa.contrast.url:http://127.0.0.1:8091/assess}") URI uri) {
        if (!"http".equals(uri.getScheme()) || !"127.0.0.1".equals(uri.getHost()))
            throw new IllegalArgumentException("Experimental engine must use loopback HTTP");
        transport=new IpaReferenceController(mapper,uri);
    }

    @PostMapping(consumes=MediaType.MULTIPART_FORM_DATA_VALUE, params="mode=contrast")
    public Map<String,Object> assess(@AuthenticationPrincipal Jwt jwt,
            @RequestPart("audio") MultipartFile audio,
            @RequestPart("targetText") String word,@RequestPart("soundId") String soundId) {
        if(jwt==null)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        if(!soundId.equals(SOUNDS.get(word)))throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"Unsupported contrast target");
        var response=transport.assess(jwt,audio,word);
        if(!"DEMO_EXPERIMENTAL".equals(response.get("mode")))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"IPA_ENGINE_INVALID_RESPONSE");
        if(!"REFERENCE".equals(response.get("status")) && !"UNASSESSABLE".equals(response.get("status")) && !"OBSERVATION".equals(response.get("status")))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"IPA_ENGINE_INVALID_RESPONSE");
        if("OBSERVATION".equals(response.get("status")) && !validObservation(response,word))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"IPA_ENGINE_INVALID_RESPONSE");
        if("REFERENCE".equals(response.get("status")) &&
            (!(response.get("margin") instanceof Number margin) || !Double.isFinite(margin.doubleValue()) ||
                Math.abs(margin.doubleValue())>2 || !Boolean.TRUE.equals(response.get("uncertain")) ||
                !word.equals(response.get("targetWord")) || !"MODEL_0_2".equals(response.get("rawScale")) ||
                !validRaw(response.get("targetRawScore")) || !validRaw(response.get("competingRawScore")) ||
                Math.abs(((Number)response.get("targetRawScore")).doubleValue() -
                    ((Number)response.get("competingRawScore")).doubleValue() - margin.doubleValue())>1e-6))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"IPA_ENGINE_INVALID_RESPONSE");
        var safe=new LinkedHashMap<String,Object>();
        for(var key:List.of("mode","status","margin","reason","warning","uncertain","targetWord",
                "competingWord","targetPhoneme","competingPhoneme","preferredPhoneme","otherPhoneme",
                "targetRawScore","competingRawScore","rawScale","analysisKind","heardWord","heardPhoneme","heardIPA"))
            if(response.containsKey(key))safe.put(key,response.get(key));
        if(!"REFERENCE".equals(response.get("status"))) {
            safe.remove("targetRawScore");safe.remove("competingRawScore");safe.remove("rawScale");
            safe.put("margin",null);
        }
        return safe;
    }
    private static boolean validRaw(Object value) {
        return value instanceof Number n && Double.isFinite(n.doubleValue()) && n.doubleValue()>=0 && n.doubleValue()<=2;
    }
    private static boolean validObservation(Map<String,Object> response,String word) {
        var heard=response.get("heardWord");
        return List.of("ship","sheep").contains(word) && word.equals(response.get("targetWord")) &&
            "WORD_OBSERVATION".equals(response.get("analysisKind")) && Boolean.TRUE.equals(response.get("uncertain")) &&
            response.get("margin")==null &&
            (("ship".equals(heard) && "ɪ".equals(response.get("heardPhoneme")) && "ʃɪp".equals(response.get("heardIPA"))) ||
             ("sheep".equals(heard) && "iː".equals(response.get("heardPhoneme")) && "ʃiːp".equals(response.get("heardIPA"))));
    }
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String,String>> failure(ResponseStatusException error) {
        var reason = error.getReason();
        var code = reason != null && reason.startsWith("IPA_") ? reason : "IPA_REQUEST_FAILED";
        return ResponseEntity.status(error.getStatusCode()).body(Map.of("code",code,"message",code));
    }
}
