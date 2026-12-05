package com.englishlearning.ipa;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.mock.web.MockMultipartFile;
import tools.jackson.databind.ObjectMapper;
import java.nio.file.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

/** Real provider smoke on existing human lexical recordings, not learner error validation. */
@EnabledIfEnvironmentVariable(named="ELA_CHIVOX_CATALOGUE_LIVE",matches="1")
class ChivoxCatalogueLiveTest {
    @Test void humanCatalogueTransport() throws Exception {
        var root=Path.of("..").toAbsolutePath().normalize();var mapper=new ObjectMapper();
        var dir=root.resolve(".artifacts/chivox-local");
        var inputs=mapper.readTree(dir.resolve("catalogue-human-inputs.json").toFile());
        var key=System.getenv("CHIVOX_API_KEY");assertNotNull(key);
        var controller=new ChivoxAssessmentController(new ChivoxClient(mapper,key),new IpaAudioNormalizer());
        var rows=new ArrayList<Map<String,Object>>();int errors=0;
        for(var input:inputs) {
            var row=new LinkedHashMap<String,Object>();row.put("input",input);
            long started=System.nanoTime();
            try {
                var bytes=Files.readAllBytes(Path.of(input.path("file").asText()));
                var result=controller.assess(ChivoxAssessmentControllerTest.JWT,
                    new MockMultipartFile("audio","human.wav","audio/wav",bytes),input.path("word").asText(),input.path("soundId").asText());
                row.put("result",result);
                if(!"REFERENCE".equals(result.get("status")))errors++;
            } catch(Exception e) {
                row.put("error",e instanceof org.springframework.web.server.ResponseStatusException r?r.getReason():e.getClass().getSimpleName());errors++;
            }
            row.put("seconds",(System.nanoTime()-started)/1e9);rows.add(row);
            mapper.writerWithDefaultPrettyPrinter().writeValue(dir.resolve("catalogue-human-results.json").toFile(),rows);
            if(row.containsKey("error"))break; // bounded calls: stop on provider/config/contract failure
        }
        assertEquals(0,errors,"Inspect ignored catalogue-human-results.json; no secrets printed");
        assertEquals(inputs.size(),rows.size());
    }
}
