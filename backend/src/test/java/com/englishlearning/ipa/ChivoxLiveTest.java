package com.englishlearning.ipa;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;
import java.nio.*;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

/** Opt-in REAL provider calls, 5 chargeable requests max. No DB or actual-user JWT. */
@EnabledIfEnvironmentVariable(named="ELA_CHIVOX_LIVE_TEST",matches="1")
class ChivoxLiveTest {
    record Case(String spoken,String target,byte[] audio,String source) {}
    @Test void realHumanMinimalPairsAndInvalidAudio() throws Exception {
        var key=System.getenv("CHIVOX_API_KEY");assertNotNull(key,"Configure key privately in environment");
        var mapper=new ObjectMapper();var root=Path.of("..").toAbsolutePath().normalize();
        var output=root.resolve(".artifacts/chivox-local");Files.createDirectories(output);
        var fixtures=root.resolve(".artifacts/openpronounce-tmp/ela-openpronounce-_saqr4r4");
        var cases=new ArrayList<Case>();
        for(var pair:List.of(new String[]{"ship","ship"},new String[]{"sheep","sheep"},
                new String[]{"ship","sheep"},new String[]{"sheep","ship"})) {
            var source=fixtures.resolve(pair[0]+".wav");
            cases.add(new Case(pair[0],pair[1],Files.readAllBytes(source),root.relativize(source).toString()));
        }
        var silence=new byte[32000];var noise=ByteBuffer.allocate(32000).order(ByteOrder.LITTLE_ENDIAN);
        var random=new Random(20261205);for(int i=0;i<16000;i++)noise.putShort((short)(random.nextGaussian()*1000));
        cases.add(new Case("silence","ship",wav(silence),"generated silence control"));
        cases.add(new Case("noise","ship",wav(noise.array()),"generated noise control"));
        cases.add(new Case("corrupt","ship",new byte[]{1,2,3},"corrupt control"));
        var controller=new ChivoxAssessmentController(new ChivoxClient(mapper,key),new IpaAudioNormalizer());
        var rows=new ArrayList<Map<String,Object>>();int failures=0,falsePass=0,falseReject=0,providerFlagged=0;
        for(var c:cases) {
            long started=System.nanoTime();var row=new LinkedHashMap<String,Object>();
            row.put("spoken",c.spoken);row.put("target",c.target);row.put("source",c.source);
            row.put("sha256",HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(c.audio)));
            try {
                var result=controller.assess(ChivoxAssessmentControllerTest.JWT,
                    new MockMultipartFile("audio","fixture.audio","application/octet-stream",c.audio),c.target,
                    c.target.equals("ship")?"kit":"fleece");
                row.put("result",result);
                boolean human=c.spoken.equals("ship") || c.spoken.equals("sheep");
                if(!human && (!"UNASSESSABLE".equals(result.get("status")) || result.containsKey("score")))failures++;
                if(human && c.spoken.equals(c.target) && !(result.get("score") instanceof Number))failures++;
                if(human) {
                    var score=result.get("score") instanceof Number n?n.doubleValue():null;
                    if(!c.spoken.equals(c.target) && score!=null && score>=ChivoxClient.DEMO_PASS_THRESHOLD)falsePass++;
                    if(c.spoken.equals(c.target) && (score==null || score<ChivoxClient.DEMO_PASS_THRESHOLD))falseReject++;
                    if(!c.spoken.equals(c.target) && mapper.writeValueAsString(result.get("phones")).contains("PROVIDER_FLAGGED"))providerFlagged++;
                }
            } catch(ResponseStatusException error) {row.put("error",error.getReason());failures++;}
            row.put("seconds",(System.nanoTime()-started)/1e9);rows.add(row);
            mapper.writerWithDefaultPrettyPrinter().writeValue(output.resolve("live-cases-demo85.json").toFile(),rows);
        }
        var report=new LinkedHashMap<String,Object>(Map.of("cases",rows,"transportFailures",failures,"falsePassAtThreshold",falsePass,"falseRejectAtThreshold",falseReject,
            "crossReadingsFlagged",providerFlagged,"demoDecisionSmoke",falsePass+falseReject==0?"PASS":"FAIL",
            "limitation","2 reused human lexical clips, 4 combinations; not independent expert error validation or real-user JWT/iPhone acceptance",
            "officialPassEnabled",false,"databaseWrites",false));
        report.put("threshold",ChivoxClient.DEMO_PASS_THRESHOLD);report.put("gradingPolicy",ChivoxClient.GRADING_POLICY);
        mapper.writerWithDefaultPrettyPrinter().writeValue(output.resolve("live-report-demo85.json").toFile(),report);
        assertEquals(0,failures,"See ignored .artifacts/chivox-local/live-report-demo85.json; no secret printed");
    }
    private static byte[] wav(byte[] pcm) {
        var b=ByteBuffer.allocate(44+pcm.length).order(ByteOrder.LITTLE_ENDIAN);
        b.put("RIFF".getBytes()).putInt(36+pcm.length).put("WAVEfmt ".getBytes()).putInt(16).putShort((short)1)
            .putShort((short)1).putInt(16000).putInt(32000).putShort((short)2).putShort((short)16)
            .put("data".getBytes()).putInt(pcm.length).put(pcm);return b.array();
    }
}
