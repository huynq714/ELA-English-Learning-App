package com.englishlearning.ipa;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.core.env.MapPropertySource;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.concurrent.*;
import static org.junit.jupiter.api.Assertions.*;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.mock.web.MockPart;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;

class ChivoxAssessmentControllerTest {
    static final Jwt JWT=Jwt.withTokenValue("unit-only").header("alg","none").subject("unit-user").build();
    static final MockMultipartFile AUDIO=new MockMultipartFile("audio","record.m4a","audio/mp4",new byte[]{1});
    static ChivoxAssessmentController controller(IpaAudioNormalizer normalizer) {
        return new ChivoxAssessmentController(new ChivoxClient(new ObjectMapper(),""),normalizer);
    }
    @Test void jwtAndTargetScopeAreRequiredBeforeAudioOrNetwork() {
        var controller=controller(new IpaAudioNormalizer(){@Override byte[] normalize(byte[] b){fail("Must not decode");return b;}});
        assertEquals(401,assertThrows(ResponseStatusException.class,()->controller.assess(null,AUDIO,"ship","kit")).getStatusCode().value());
        assertEquals(422,assertThrows(ResponseStatusException.class,()->controller.assess(JWT,AUDIO,"ship","fleece")).getStatusCode().value());
        assertEquals(422,assertThrows(ResponseStatusException.class,()->controller.assess(JWT,AUDIO,"day","d")).getStatusCode().value());
    }
    @Test void emptyAndOversizedUploadsHaveNoGrade() {
        var controller=controller(new IpaAudioNormalizer());
        assertFalse(controller.assess(JWT,new MockMultipartFile("audio",new byte[0]),"ship","kit").containsKey("score"));
        var large=new MockMultipartFile("audio",new byte[8*1024*1024+1]);
        assertEquals(413,assertThrows(ResponseStatusException.class,()->controller.assess(JWT,large,"ship","kit")).getStatusCode().value());
    }
    @Test void invalidAudioDoesNotReachProvider() {
        var controller=controller(new IpaAudioNormalizer(){@Override byte[] normalize(byte[] b){throw new Unassessable("Invalid signal");}});
        assertEquals("UNASSESSABLE",controller.assess(JWT,AUDIO,"ship","kit").get("status"));
    }
    @Test void nativeMultipartBindsOnExistingJwtProtectedIpaPath() throws Exception {
        var controller=controller(new IpaAudioNormalizer(){@Override byte[] normalize(byte[] b){throw new Unassessable("control");}});
        var mvc=MockMvcBuilders.standaloneSetup(controller).setCustomArgumentResolvers(new AuthenticationPrincipalArgumentResolver()).build();
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(JWT));
        try {
            var result=mvc.perform(multipart("/api/v1/ipa/reference").file(AUDIO)
                .part(new MockPart("targetText","ship".getBytes()),new MockPart("soundId","kit".getBytes()))
                .queryParam("mode","chivox")).andReturn().getResponse();
            assertEquals(200,result.getStatus(),result.getContentAsString());
            assertTrue(result.getContentAsString().contains("UNASSESSABLE"));
        }finally{SecurityContextHolder.clearContext();}
    }
    @Test void disabledChivoxCannotFallThroughToLegacyEngine() throws Exception {
        var legacy=new IpaReferenceController(new ObjectMapper(),java.net.URI.create("http://127.0.0.1:1/assess"));
        var response=MockMvcBuilders.standaloneSetup(legacy).build()
            .perform(multipart("/api/v1/ipa/reference").queryParam("mode","chivox")).andReturn();
        assertTrue(response.getResponse().getStatus()>=400);assertNull(response.getHandler());
    }
    @Test void parallelPressDoesNotStartAnotherChargeableOperation() throws Exception {
        var entered=new CountDownLatch(1);var release=new CountDownLatch(1);
        var controller=controller(new IpaAudioNormalizer(){@Override byte[] normalize(byte[] b){
            entered.countDown();try{release.await(3,TimeUnit.SECONDS);}catch(InterruptedException e){Thread.currentThread().interrupt();}
            throw new Unassessable("control");}});
        var executor=Executors.newSingleThreadExecutor();
        try {
            var first=executor.submit(()->controller.assess(JWT,AUDIO,"ship","kit"));assertTrue(entered.await(2,TimeUnit.SECONDS));
            assertEquals(429,assertThrows(ResponseStatusException.class,()->controller.assess(JWT,AUDIO,"ship","kit")).getStatusCode().value());
            release.countDown();assertEquals("UNASSESSABLE",first.get(2,TimeUnit.SECONDS).get("status"));
        }finally{release.countDown();executor.shutdownNow();}
    }
    @Test void defaultOffAndProductionCannotEnable() {
        for(var config:new String[][]{{"dev","false"},{"prod","true"},{"dev,prod","true"}}) {
            try(var context=new AnnotationConfigApplicationContext()) {
                context.getEnvironment().setActiveProfiles(config[0].split(","));
                context.getEnvironment().getPropertySources().addFirst(new MapPropertySource("test",Map.of("ela.ipa.chivox.enabled",config[1])));
                context.getBeanFactory().registerSingleton("objectMapper",new ObjectMapper());
                context.register(ChivoxAssessmentController.class);context.refresh();
                assertTrue(context.getBeansOfType(ChivoxAssessmentController.class).isEmpty());
            }
        }
    }
}
