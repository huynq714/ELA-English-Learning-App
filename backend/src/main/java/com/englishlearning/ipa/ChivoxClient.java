package com.englishlearning.ipa;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;

/** Server-only provider client. Scores remain provider estimates, never completion. */
final class ChivoxClient {
    private final ObjectMapper mapper;
    private final String key;
    private final URI endpoint;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5))
        .followRedirects(HttpClient.Redirect.NEVER).build();

    ChivoxClient(ObjectMapper mapper,String key) {
        this(mapper,key,URI.create("https://mcp-global.cloud.chivox.com/"));
    }
    // Package-private loopback seam for transport tests; runtime uses the fixed HTTPS host.
    ChivoxClient(ObjectMapper mapper,String key,URI endpoint) {
        this.mapper=mapper;this.key=key==null?"":key.trim();this.endpoint=endpoint;
        if (!("https".equals(endpoint.getScheme()) && "mcp-global.cloud.chivox.com".equals(endpoint.getHost())) &&
            !("http".equals(endpoint.getScheme()) && "127.0.0.1".equals(endpoint.getHost())))
            throw new IllegalArgumentException("Unsupported Chivox endpoint");
    }
    Map<String,Object> assess(byte[] mp3,String word) {
        if(key.isBlank())throw failure("CHIVOX_NOT_CONFIGURED");
        if(key.length()>4096 || key.contains("\n") || key.contains("\r"))throw failure("CHIVOX_INVALID_KEY_CONFIG");
        try {
            var initialized=exchange(1,"initialize",Map.of("protocolVersion","2024-11-05","capabilities",Map.of(),
                "clientInfo",Map.of("name","ela-ipa","version","1.0")),null);
            var session=initialized.session();
            var called=exchange(2,"tools/call",Map.of("name","en_word_correction","arguments",Map.of(
                "ref_text",word,"audio_base64",Base64.getEncoder().encodeToString(mp3),
                "accent",1,"rank",100,"attachAudioUrl",0)),session);
            var payload=called.body().path("result");
            if(payload.path("isError").asBoolean(false))throw failure("CHIVOX_ENGINE_FAILED");
            JsonNode content=payload.path("structuredContent");
            if(!content.isObject()) {
                var blocks=payload.path("content");
                if(!blocks.isArray() || blocks.size()!=1 || !"text".equals(blocks.get(0).path("type").asText()))
                    throw failure("CHIVOX_INVALID_RESPONSE");
                content=mapper.readTree(blocks.get(0).path("text").asText());
            }
            return normalize(content,word);
        } catch(ResponseStatusException e){throw e;}
        catch(HttpTimeoutException e){throw new ResponseStatusException(HttpStatus.GATEWAY_TIMEOUT,"CHIVOX_TIMEOUT");}
        catch(InterruptedException e){Thread.currentThread().interrupt();throw failure("CHIVOX_UNAVAILABLE");}
        catch(Exception e){throw failure("CHIVOX_UNAVAILABLE");}
    }
    private record Reply(JsonNode body,String session) {}
    private Reply exchange(int id,String method,Map<String,Object> params,String session) throws Exception {
        var body=mapper.writeValueAsBytes(Map.of("jsonrpc","2.0","id",id,"method",method,"params",params));
        var request=HttpRequest.newBuilder(endpoint).timeout(Duration.ofSeconds(60))
            .header("Authorization","Bearer "+key).header("Content-Type","application/json")
            .header("Accept","application/json, text/event-stream").POST(HttpRequest.BodyPublishers.ofByteArray(body));
        if(session!=null)request.header("Mcp-Session-Id",session);
        var response=http.send(request.build(),HttpResponse.BodyHandlers.ofString(java.nio.charset.StandardCharsets.UTF_8));
        if(response.statusCode()!=200) {
            throw failure(switch(response.statusCode()) {
                case 401,403->"CHIVOX_AUTH_REJECTED";case 402->"CHIVOX_QUOTA_EXHAUSTED";
                case 429->"CHIVOX_RATE_LIMITED";default->"CHIVOX_UNAVAILABLE";});
        }
        var text=response.body();
        if(text.length()>512*1024)throw failure("CHIVOX_INVALID_RESPONSE");
        if(response.headers().firstValue("Content-Type").orElse("").contains("text/event-stream")) {
            var events=text.replace("\r\n","\n").split("\n\n");String found=null;
            for(var event:events) {
                var data=event.lines().filter(l->l.startsWith("data:")).map(l->l.substring(5).stripLeading())
                    .collect(java.util.stream.Collectors.joining("\n"));
                if(!data.isBlank() && data.startsWith("{")) {
                    var item=mapper.readTree(data);
                    if(item.path("id").asInt(-1)==id)found=data;
                }
            }
            if(found==null)throw failure("CHIVOX_INVALID_RESPONSE");text=found;
        }
        var parsed=mapper.readTree(text);
        if(parsed.has("error"))throw failure("CHIVOX_ENGINE_FAILED");
        if(parsed.path("id").asInt(-1)!=id || !parsed.path("result").isObject())throw failure("CHIVOX_INVALID_RESPONSE");
        return new Reply(parsed,response.headers().firstValue("Mcp-Session-Id").orElse(null));
    }

    static Map<String,Object> normalize(JsonNode envelope,String word) {
        var request=envelope.path("request");var result=envelope.path("result");
        if(!word.equals(request.path("refText").asText()) || !"en.word.pron".equals(request.path("coreType").asText()) ||
            request.path("accent").asInt(-1)!=1 || request.path("rank").asInt(-1)!=100 || result.path("rank").asInt(-1)!=100)
            throw failure("CHIVOX_INVALID_RESPONSE");
        var info=result.path("info");
        if(result.path("forceout").asInt(-1)!=0 || info.path("tipId").asInt(-1)!=0 ||
            !finite(result.path("wavetime")) || result.path("wavetime").asDouble()<=0 ||
            !finite(info.path("volume")) || info.path("volume").asDouble()<=0)
            return unavailable("Chivox không nhận được tiếng nói hợp lệ. Hãy thu lại.");
        // Observed valid sheep has forceout=0/tipId=0 and trunc=1. These flags
        // are diagnostics, not documented rejection codes. Preserve warnings;
        // local waveform checks still reject severely clipped/invalid audio.
        var warnings=new ArrayList<String>();
        if(info.path("clip").asInt(0)!=0)warnings.add("PROVIDER_CLIPPING_WARNING");
        if(info.path("trunc").asInt(0)!=0)warnings.add("PROVIDER_TRUNCATION_WARNING");
        var score=result.path("overall");
        if(!boundedScore(score))throw failure("CHIVOX_INVALID_RESPONSE");
        var words=result.path("details").path("word");
        if(!words.isArray() || words.size()!=1 || !word.equals(words.get(0).path("name").asText()))
            throw failure("CHIVOX_INVALID_RESPONSE");
        var rawPhones=words.get(0).path("phone");
        if(!rawPhones.isArray() || rawPhones.size()!=3)throw failure("CHIVOX_INVALID_RESPONSE");
        String[] expected={"sh",word.equals("ship")?"ih":"iy","p"};
        var phones=new ArrayList<Map<String,Object>>();
        for(int i=0;i<3;i++) {
            var p=rawPhones.get(i);var label=p.path("lab").asText();
            if(!expected[i].equals(label) || !p.path("is_err").isIntegralNumber())throw failure("CHIVOX_INVALID_RESPONSE");
            var error=p.path("is_err").asInt();
            var phone=new LinkedHashMap<String,Object>();
            phone.put("expected",ipa(label));phone.put("observed",ipa(p.path("rec").asText()));
            phone.put("issue",error==0?"NONE":"PROVIDER_FLAGGED");
            // Correction tool has no per-phone numeric grade: never invent one.
            if(boundedScore(p.path("score")))phone.put("score",p.path("score").asDouble());
            if(error!=0 && (label.equals("ih") || label.equals("iy")))
                phone.put("suggestion",label.equals("ih")?"Thả lỏng, hạ lưỡi một chút và đọc /ɪ/ ngắn hơn.":
                    "Nâng lưỡi gần vòm miệng hơn, môi hơi dẹt và giữ /iː/ dài hơn.");
            phones.add(phone);
        }
        return Map.of("provider","CHIVOX","status","REFERENCE","targetWord",word,"locale","en-GB",
            "score",score.asDouble(),"scoreKind","PROVIDER_ESTIMATE_UNVALIDATED","phones",phones,
            "officialPassEnabled",false,"notice","Điểm Chivox tham khảo; kiểm thử ship/sheep chưa đạt, không xét hoàn thành.","audioWarnings",warnings);
    }
    private static String ipa(String p) {return switch(p){case "sh"->"ʃ";case "ih"->"ɪ";case "iy"->"iː";case "p"->"p";default->null;};}
    private static boolean finite(JsonNode n){return n.isNumber() && Double.isFinite(n.asDouble());}
    private static boolean boundedScore(JsonNode n){return finite(n) && n.asDouble()>=0 && n.asDouble()<=100;}
    static Map<String,Object> unavailable(String reason){return Map.of("provider","CHIVOX","status","UNASSESSABLE","reason",reason,"officialPassEnabled",false);}
    private static ResponseStatusException failure(String code){return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,code);}
}
