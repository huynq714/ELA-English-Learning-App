package com.englishlearning.ipa;

import tools.jackson.databind.ObjectMapper;
import java.util.*;

/** Generated lesson allowlist; never accept arbitrary client reference text. */
final class ChivoxTargets {
    record Target(String soundId,String word,String ipa,String targetPhoneme,String guidance) {}
    static final List<Target> ALL=load();
    private static List<Target> load() {
        try(var input=ChivoxTargets.class.getResourceAsStream("/ipa-chivox-targets.json")) {
            if(input==null)throw new IllegalStateException("Missing IPA targets");
            var result=new ArrayList<Target>();
            for(var n:new ObjectMapper().readTree(input)) result.add(new Target(n.path("soundId").asText(),
                n.path("word").asText(),n.path("ipa").asText(),n.path("targetPhoneme").asText(),n.path("guidance").asText()));
            if(result.size()!=88 || result.stream().map(Target::soundId).distinct().count()!=44)
                throw new IllegalStateException("Incomplete IPA targets");
            return List.copyOf(result);
        } catch(Exception e){throw new ExceptionInInitializerError(e);}
    }
    static Target find(String word,String soundId) {
        return ALL.stream().filter(t->t.word().equals(word) && t.soundId().equals(soundId)).findFirst().orElse(null);
    }
}
