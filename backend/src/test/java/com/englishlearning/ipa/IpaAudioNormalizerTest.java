package com.englishlearning.ipa;
import org.junit.jupiter.api.Test;
import java.nio.*;
import static org.junit.jupiter.api.Assertions.*;

/** Generated signal controls test quality rejection, not pronunciation accuracy. */
class IpaAudioNormalizerTest {
    @Test void silenceAndNoiseAreNotSpeech() {
        assertThrows(IpaAudioNormalizer.Unassessable.class,()->IpaAudioNormalizer.checkPcm(new byte[32000]));
        var random=new java.util.Random(20261205);var pcm=ByteBuffer.allocate(32000).order(ByteOrder.LITTLE_ENDIAN);
        for(int i=0;i<16000;i++)pcm.putShort((short)(random.nextGaussian()*1000));
        assertThrows(IpaAudioNormalizer.Unassessable.class,()->IpaAudioNormalizer.checkPcm(pcm.array()));
    }
    @Test void durationAndInvalidByteLengthRejected() {
        assertThrows(IpaAudioNormalizer.Unassessable.class,()->IpaAudioNormalizer.checkPcm(new byte[3]));
        assertThrows(IpaAudioNormalizer.Unassessable.class,()->IpaAudioNormalizer.checkPcm(new byte[260000]));
    }
    @Test void heavilyClippedAudioRejected() {
        var pcm=ByteBuffer.allocate(32000).order(ByteOrder.LITTLE_ENDIAN);
        for(int i=0;i<16000;i++)pcm.putShort((short)(i%2==0?32767:-32768));
        assertThrows(IpaAudioNormalizer.Unassessable.class,()->IpaAudioNormalizer.checkPcm(pcm.array()));
    }
}
