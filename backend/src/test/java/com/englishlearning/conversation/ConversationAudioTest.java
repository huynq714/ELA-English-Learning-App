package com.englishlearning.conversation;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Assumptions;
import static org.junit.jupiter.api.Assertions.*;

/** Synthetic tone is only a codec fixture; never speech/model quality evidence. */
class ConversationAudioTest {
    @Test void realFfmpegRoundTripIsDeterministicAndRejectsPlaylists() throws Exception {
        Process process;
        try{process=new ProcessBuilder("ffmpeg","-version").redirectOutput(ProcessBuilder.Redirect.DISCARD).redirectError(ProcessBuilder.Redirect.DISCARD).start();}
        catch(java.io.IOException e){Assumptions.abort("FFmpeg unavailable; codec check not executed");return;}
        Assumptions.assumeTrue(process.waitFor()==0,"FFmpeg unavailable");
        var pcm=java.nio.ByteBuffer.allocate(32000).order(java.nio.ByteOrder.LITTLE_ENDIAN);
        for(int i=0;i<16000;i++)pcm.putShort((short)(Math.sin(2*Math.PI*220*i/16000)*4000));
        var audio=new ConversationAudio();var source=ConversationAudio.wav(pcm.array());
        var normalized=audio.normalize(source);
        assertEquals("RIFF",new String(normalized,0,4));assertArrayEquals(normalized,audio.normalize(source));
        assertThrows(ConversationException.class,()->audio.normalize("#EXTM3U\nhttp://127.0.0.1/private.wav".getBytes()));
    }
}
