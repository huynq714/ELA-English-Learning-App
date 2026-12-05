package com.englishlearning.ipa;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;
import java.net.*;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.jupiter.api.Assertions.*;

/** Mock protocol tests only; these scores do not prove provider accuracy. */
class ChivoxClientTest {
    static final ObjectMapper MAPPER=new ObjectMapper();
    static String fixture() {
        return """
            {"request":{"refText":"ship","coreType":"en.word.pron","accent":1,"rank":100},
             "result":{"rank":100,"overall":92,"wavetime":600,"forceout":0,
             "info":{"tipId":0,"volume":1000,"clip":0,"trunc":0},
             "details":{"word":[{"name":"ship","phone":[
              {"lab":"sh","rec":"sh","is_err":0},
              {"lab":"ih","rec":"iy","is_err":1},
              {"lab":"p","rec":"p","is_err":0}]}]}}}
            """;
    }
    @Test void demoThresholdIsExactly85WithoutRounding() throws Exception {
        for(double score:new double[]{0,80,84,84.999,85,85.001,100}) {
            var result=ChivoxClient.normalize(MAPPER.readTree(fixture().replace("\"overall\":92","\"overall\":"+score)),"ship");
            assertEquals(score,result.get("score"));
            assertEquals(score>=85?"PASS":"FAIL",result.get("demoVerdict"));
            assertEquals(85,result.get("demoPassThreshold"));
            assertEquals(false,result.get("officialPassEnabled"));
        }
    }
    @Test void invalidNumbersCannotBecomeDemoPass() {
        for(double value:new double[]{Double.NaN,Double.POSITIVE_INFINITY,-1,101})
            assertThrows(ResponseStatusException.class,()->ChivoxClient.demoVerdict(value));
        var unknown=ChivoxClient.unavailable("no speech");
        assertEquals("UNASSESSABLE",unknown.get("demoVerdict"));assertFalse(unknown.containsKey("score"));
    }
    @Test void realSchemaIsNormalizedWithoutInventingPhoneScoresOrPass() throws Exception {
        var r=ChivoxClient.normalize(MAPPER.readTree(fixture()),"ship");
        assertEquals(92.0,r.get("score"));assertEquals(false,r.get("officialPassEnabled"));
        var serialized=MAPPER.writeValueAsString(r);
        assertTrue(serialized.contains("PROVIDER_FLAGGED"));assertTrue(serialized.contains("iː"));
        assertFalse(serialized.contains("api-key"));assertFalse(r.containsKey("pass"));
        var phones=(java.util.List<?>)r.get("phones");
        assertFalse(((Map<?,?>)phones.get(1)).containsKey("score"));
    }
    @Test void recognitionFailureIsUnassessableEvenWithZeroGrade() throws Exception {
        var bad=fixture().replace("\"overall\":92","\"overall\":0").replace("\"wavetime\":600","\"wavetime\":0");
        var result=ChivoxClient.normalize(MAPPER.readTree(bad),"ship");
        assertEquals("UNASSESSABLE",result.get("status"));assertFalse(result.containsKey("score"));
    }
    @Test void realZeroIsNotReplacedWithFakeMinimum() throws Exception {
        assertEquals(0.0,ChivoxClient.normalize(MAPPER.readTree(fixture().replace("\"overall\":92","\"overall\":0")),"ship").get("score"));
    }
    @Test void nonfatalProviderDiagnosticsAreNotInventedRejectionCodes() throws Exception {
        var result=ChivoxClient.normalize(MAPPER.readTree(fixture().replace("\"trunc\":0","\"trunc\":1")),"ship");
        assertEquals(92.0,result.get("score"));
        assertEquals(java.util.List.of("PROVIDER_TRUNCATION_WARNING"),result.get("audioWarnings"));
    }
    @Test void rejectsWrongWordAccentPhoneAndInvalidGrade() {
        for(var bad:java.util.List.of(fixture().replace("\"refText\":\"ship\"","\"refText\":\"sheep\""),
                fixture().replace("\"accent\":1","\"accent\":2"),fixture().replace("\"lab\":\"ih\"","\"lab\":\"iy\""),
                fixture().replace("\"overall\":92","\"overall\":101")))
            assertThrows(ResponseStatusException.class,()->ChivoxClient.normalize(MAPPER.readTree(bad),"ship"));
    }
    @Test void blankKeyNeverCallsNetwork() {
        var error=assertThrows(ResponseStatusException.class,()->new ChivoxClient(MAPPER,"").assess(new byte[]{1},"ship"));
        assertEquals("CHIVOX_NOT_CONFIGURED",error.getReason());
    }
    @Test void mcpSessionBritishScaleAndAudioAreForwardedWithoutProviderSecretInResult() throws Exception {
        var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        var received=new AtomicReference<String>();
        server.createContext("/",exchange->{
            var request=MAPPER.readTree(exchange.getRequestBody().readAllBytes());
            byte[] response;
            if("initialize".equals(request.path("method").asText())) {
                exchange.getResponseHeaders().add("Mcp-Session-Id","unit-session");
                response="{\"jsonrpc\":\"2.0\",\"id\":1,\"result\":{\"protocolVersion\":\"2024-11-05\"}}".getBytes();
            } else {
                received.set(exchange.getRequestHeaders().getFirst("Mcp-Session-Id")+request.path("params"));
                response=MAPPER.writeValueAsBytes(Map.of("jsonrpc","2.0","id",2,"result",Map.of("content",
                    java.util.List.of(Map.of("type","text","text",fixture())))));
            }
            exchange.getResponseHeaders().add("Content-Type","application/json");
            exchange.sendResponseHeaders(200,response.length);exchange.getResponseBody().write(response);exchange.close();
        });server.start();
        try {
            var client=new ChivoxClient(MAPPER,"unit-key-not-real",URI.create("http://127.0.0.1:"+server.getAddress().getPort()+"/"));
            var response=client.assess(new byte[]{1,2,3},"ship");
            assertTrue(received.get().startsWith("unit-session"));
            assertTrue(received.get().contains("\"accent\":1"));assertTrue(received.get().contains("AQID"));
            assertEquals(92.0,response.get("score"));assertFalse(MAPPER.writeValueAsString(response).contains("unit-key"));
        } finally{server.stop(0);}
    }
    @Test void providerAuthenticationAndQuotaErrorsAreNotUserJwtFailures() throws Exception {
        for(int code:new int[]{401,403,402,429,500}) {
            var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
            server.createContext("/",e->{e.sendResponseHeaders(code,0);e.close();});server.start();
            try {
                var client=new ChivoxClient(MAPPER,"unit",URI.create("http://127.0.0.1:"+server.getAddress().getPort()+"/"));
                var error=assertThrows(ResponseStatusException.class,()->client.assess(new byte[]{1},"ship"));
                assertEquals(503,error.getStatusCode().value());
            } finally{server.stop(0);}
        }
    }
}
