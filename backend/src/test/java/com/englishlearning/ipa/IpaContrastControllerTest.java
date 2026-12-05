package com.englishlearning.ipa;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.core.env.MapPropertySource;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;
import java.net.URI;
import java.util.Map;
import java.util.List;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.mock.web.MockPart;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.junit.jupiter.api.Assertions.*;

class IpaContrastControllerTest {
    @Test void multipartTextPartsBindLikeNativeFormDataAndReachTransport() throws Exception {
        var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        var received=new java.util.concurrent.atomic.AtomicReference<String>();
        server.createContext("/assess",exchange->{
            received.set(new String(exchange.getRequestBody().readAllBytes(),java.nio.charset.StandardCharsets.UTF_8));
            var bytes="{\"mode\":\"DEMO_EXPERIMENTAL\",\"status\":\"REFERENCE\",\"targetWord\":\"ship\",\"rawScale\":\"MODEL_0_2\",\"targetRawScore\":1.9,\"competingRawScore\":1.8,\"margin\":0.1,\"uncertain\":true}".getBytes();
            exchange.sendResponseHeaders(200,bytes.length);exchange.getResponseBody().write(bytes);exchange.close();
        });
        server.start();
        try {
            var controller=new IpaContrastController(new ObjectMapper(),URI.create("http://127.0.0.1:"+server.getAddress().getPort()+"/assess"));
            var mvc=MockMvcBuilders.standaloneSetup(controller).setCustomArgumentResolvers(new AuthenticationPrincipalArgumentResolver()).build();
            var jwt=Jwt.withTokenValue("fixture-only").header("alg","none").subject("fixture").build();
            SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt));
            var result=mvc.perform(multipart("/api/v1/ipa/reference")
                .file(new MockMultipartFile("audio","ipa-recording.m4a","audio/mp4",new byte[]{1,2,3}))
                .part(new MockPart("targetText","ship".getBytes()),new MockPart("soundId","kit".getBytes()))
                .queryParam("mode","contrast")).andReturn().getResponse();
            assertEquals(200,result.getStatus(),result.getContentAsString());
            assertTrue(received.get().contains("ship"));
            assertTrue(result.getContentAsString().contains("REFERENCE"));
        } finally {SecurityContextHolder.clearContext();server.stop(0);}
    }
    @Test void scopedErrorResponseRetainsBusyCode() {
        var controller=new IpaContrastController(new ObjectMapper(),URI.create("http://127.0.0.1:8091/assess"));
        var response=controller.failure(new ResponseStatusException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"IPA_ENGINE_BUSY"));
        assertEquals(503,response.getStatusCode().value());
        assertEquals("IPA_ENGINE_BUSY",response.getBody().get("message"));
    }
    @Test void flagIsOffByDefault(){assertDisabled(new String[]{"dev"},Map.of());}
    @Test void productionCannotEnableDemo(){assertDisabled(new String[]{"prod"},Map.of("ela.ipa.contrast.enabled","true"));}
    @Test void mixedProductionProfileCannotEnableDemo(){assertDisabled(new String[]{"dev","prod"},Map.of("ela.ipa.contrast.enabled","true"));}
    @Test void developmentFlagCreatesController(){
        try(var context=context(new String[]{"dev"},Map.of("ela.ipa.contrast.enabled","true"))){
            assertNotNull(context.getBean(IpaContrastController.class));
        }
    }
    @Test void jwtRequiredEvenForDevelopment(){
        var controller=new IpaContrastController(new ObjectMapper(),URI.create("http://127.0.0.1:8091/assess"));
        var error=assertThrows(ResponseStatusException.class,()->controller.assess(null,
            new MockMultipartFile("audio",new byte[]{1}),"ship","kit"));
        assertEquals(401,error.getStatusCode().value());
    }
    @Test void nonLoopbackEngineRejected(){
        assertThrows(IllegalArgumentException.class,()->new IpaContrastController(new ObjectMapper(),URI.create("https://example.com")));
    }
    @Test void bridgeNeverExposesInjectedGradeFields() throws Exception {
        var result=fixture("{\"mode\":\"DEMO_EXPERIMENTAL\",\"status\":\"REFERENCE\",\"margin\":0.03,\"uncertain\":true,\"targetWord\":\"ship\",\"rawScale\":\"MODEL_0_2\",\"targetRawScore\":1.99,\"competingRawScore\":1.96,\"score\":99,\"pass\":true}");
        assertFalse(result.containsKey("score"));assertFalse(result.containsKey("pass"));
        assertEquals(0.03,((Number)result.get("margin")).doubleValue());
        assertEquals(1.99,((Number)result.get("targetRawScore")).doubleValue());
    }
    @Test void unassessableNeverExposesRawValues() throws Exception {
        var result=fixture("{\"mode\":\"DEMO_EXPERIMENTAL\",\"status\":\"UNASSESSABLE\",\"targetRawScore\":2,\"competingRawScore\":0,\"margin\":2}");
        assertFalse(result.containsKey("targetRawScore"));assertNull(result.get("margin"));
    }
    @Test void recognitionObservationIsSeparateFromGradeAndRawRegression() throws Exception {
        var result=fixture("""
            {"mode":"DEMO_EXPERIMENTAL","status":"OBSERVATION","analysisKind":"WORD_OBSERVATION",
             "targetWord":"ship","heardWord":"sheep","heardPhoneme":"iː","heardIPA":"ʃiːp",
             "uncertain":true,"margin":null,"score":99,"pass":true,"targetRawScore":2}
            """);
        assertEquals("OBSERVATION",result.get("status"));
        assertEquals("sheep",result.get("heardWord"));
        assertFalse(result.containsKey("score"));assertFalse(result.containsKey("pass"));
        assertFalse(result.containsKey("targetRawScore"));assertNull(result.get("margin"));
    }
    @Test void observationCannotContradictHeardWordOrTargetBinding() {
        var valid="""
            {"mode":"DEMO_EXPERIMENTAL","status":"OBSERVATION","analysisKind":"WORD_OBSERVATION",
             "targetWord":"ship","heardWord":"sheep","heardPhoneme":"iː","heardIPA":"ʃiːp",
             "uncertain":true,"margin":null}
            """;
        for(var invalid:List.of(valid.replace("ʃiːp","ʃɪp"),valid.replace("\"targetWord\":\"ship\"","\"targetWord\":\"sheep\""),
                valid.replace("\"uncertain\":true","\"uncertain\":false")))
            assertThrows(ResponseStatusException.class,()->fixture(invalid));
    }
    @Test void inconsistentRawDifferenceRejected() {
        assertThrows(ResponseStatusException.class,()->fixture("{\"mode\":\"DEMO_EXPERIMENTAL\",\"status\":\"REFERENCE\",\"margin\":0.5,\"uncertain\":true,\"targetWord\":\"ship\",\"rawScale\":\"MODEL_0_2\",\"targetRawScore\":1.99,\"competingRawScore\":1.96}"));
    }
    @Test void invalidFeedbackIsRejected() {
        var error=assertThrows(ResponseStatusException.class,()->fixture("{\"mode\":\"DEMO_EXPERIMENTAL\",\"status\":\"REFERENCE\",\"margin\":8,\"uncertain\":true}"));
        assertEquals(503,error.getStatusCode().value());
    }
    @Test void disabledModeCannotFallBackToLegacyHandler() throws Exception {
        var legacy=new IpaReferenceController(new ObjectMapper(),URI.create("http://127.0.0.1:1/assess"));
        var mvc=MockMvcBuilders.standaloneSetup(legacy).build();
        var response=mvc.perform(multipart("/api/v1/ipa/reference").param("mode","contrast")).andReturn();
        assertTrue(response.getResponse().getStatus()>=400);
        assertNull(response.getHandler());
    }
    private static Map<String,Object> fixture(String body) throws Exception {
        var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        server.createContext("/assess",exchange->{var bytes=body.getBytes(java.nio.charset.StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200,bytes.length);exchange.getResponseBody().write(bytes);exchange.close();});
        server.start();
        try {
            var controller=new IpaContrastController(new ObjectMapper(),URI.create("http://127.0.0.1:"+server.getAddress().getPort()+"/assess"));
            var jwt=Jwt.withTokenValue("unit-test-only").header("alg","none").subject("fixture").build();
            return controller.assess(jwt,new MockMultipartFile("audio","clip.wav","audio/wav",new byte[]{1}),"ship","kit");
        } finally {server.stop(0);}
    }
    private static AnnotationConfigApplicationContext context(String[] profiles,Map<String,Object> properties){
        var context=new AnnotationConfigApplicationContext();
        context.getEnvironment().setActiveProfiles(profiles);
        context.getEnvironment().getPropertySources().addFirst(new MapPropertySource("test",properties));
        context.getBeanFactory().registerSingleton("objectMapper",new ObjectMapper());
        context.register(IpaContrastController.class);context.refresh();return context;
    }
    private static void assertDisabled(String[] profiles,Map<String,Object> properties){
        try(var context=context(profiles,properties)){assertTrue(context.getBeansOfType(IpaContrastController.class).isEmpty());}
    }
}
