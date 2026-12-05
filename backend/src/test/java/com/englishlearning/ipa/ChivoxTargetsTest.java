package com.englishlearning.ipa;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

class ChivoxTargetsTest {
    @Test void all44LessonsHaveExactlyTwoBoundTargets() {
        assertEquals(88,ChivoxTargets.ALL.size());
        assertEquals(44,ChivoxTargets.ALL.stream().map(ChivoxTargets.Target::soundId).distinct().count());
        for(var t:ChivoxTargets.ALL) {
            assertEquals(2,ChivoxTargets.ALL.stream().filter(x->x.soundId().equals(t.soundId())).count());
            assertSame(t,ChivoxTargets.find(t.word(),t.soundId()));
            assertFalse(t.ipa().isBlank());assertFalse(t.guidance().isBlank());
            var result=ChivoxAssessmentControllerTest.controller(new IpaAudioNormalizer()).assess(
                ChivoxAssessmentControllerTest.JWT,new org.springframework.mock.web.MockMultipartFile("audio",new byte[0]),t.word(),t.soundId());
            assertEquals("UNASSESSABLE",result.get("status"));assertFalse(result.containsKey("score"));
        }
        assertNull(ChivoxTargets.find("ship","fleece"));assertNull(ChivoxTargets.find("day","d"));
    }
    @Test void variablePhonemeCountsAndUnknownProviderLabelsAreNotInvented() throws Exception {
        var fixture=ChivoxClientTest.fixture().replace("ship","banana");
        var tree=new ObjectMapper().readTree(fixture);
        var result=ChivoxClient.normalize(tree,"banana");
        assertEquals(92.0,result.get("score"));
        for(var count:new int[]{1,4,7}) {
            var phones=String.join(",",java.util.Collections.nCopies(count,"{\"lab\":\"b\",\"rec\":\"b\",\"is_err\":0}"));
            var variable=fixture.replaceAll("(?s)\\\"phone\\\":\\[.*?\\]","\"phone\":["+phones+"]");
            assertEquals(count,((java.util.List<?>)ChivoxClient.normalize(new ObjectMapper().readTree(variable),"banana").get("phones")).size());
        }
        var unknown=fixture.replace("\"lab\":\"sh\"","\"lab\":\"unmapped\"");
        var json=new ObjectMapper().writeValueAsString(ChivoxClient.normalize(new ObjectMapper().readTree(unknown),"banana"));
        assertTrue(json.contains("PROVIDER"));assertTrue(json.contains("unmapped"));
        var empty=fixture.replace("\"lab\":\"sh\"","\"lab\":\"\"");
        assertThrows(ResponseStatusException.class,()->ChivoxClient.normalize(new ObjectMapper().readTree(empty),"banana"));
    }
}
