package com.englishlearning.ipa;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.nio.file.*;
import java.util.concurrent.TimeUnit;

/** Bounded FFmpeg decoding and conservative voice checks; no model or audio retention. */
class IpaAudioNormalizer {
    static final class Unassessable extends RuntimeException {
        Unassessable(String reason){super(reason);}
    }
    byte[] normalize(byte[] input) {
        Path directory=null;
        try {
            directory=Files.createTempDirectory("ela-chivox-");
            var source=directory.resolve("input.audio");var pcm=directory.resolve("decoded.pcm");var mp3=directory.resolve("normalized.mp3");
            Files.write(source,input);
            run("-i",source.toString(),"-t","8.1","-ar","16000","-ac","1","-f","s16le",pcm.toString());
            checkPcm(Files.readAllBytes(pcm));
            // Hosted Chivox MCP currently labels inline bytes as MP3; explicitly encode it.
            run("-f","s16le","-ar","16000","-ac","1","-i",pcm.toString(),
                "-codec:a","libmp3lame","-b:a","64k",mp3.toString());
            var bytes=Files.readAllBytes(mp3);
            if(bytes.length==0 || bytes.length>128*1024)throw new Unassessable("Bản ghi không hợp lệ.");
            return bytes;
        } catch(Unassessable | ResponseStatusException e){throw e;}
        catch(IOException e){throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"CHIVOX_AUDIO_TOOL_UNAVAILABLE");}
        catch(InterruptedException e){Thread.currentThread().interrupt();throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"CHIVOX_AUDIO_INTERRUPTED");}
        finally {
            if(directory!=null) {
                for(var name:new String[]{"input.audio","decoded.pcm","normalized.mp3"})
                    try{Files.deleteIfExists(directory.resolve(name));}catch(IOException ignored){}
                try{Files.deleteIfExists(directory);}catch(IOException ignored){}
            }
        }
    }
    private static void run(String... args) throws IOException,InterruptedException {
        var command=new java.util.ArrayList<String>(java.util.List.of("ffmpeg","-v","error","-nostdin"));
        command.addAll(java.util.List.of(args));
        var process=new ProcessBuilder(command).redirectOutput(ProcessBuilder.Redirect.DISCARD)
            .redirectError(ProcessBuilder.Redirect.DISCARD).start();
        try {
            if(!process.waitFor(20,TimeUnit.SECONDS))throw new Unassessable("Giải mã bản ghi quá thời gian.");
            if(process.exitValue()!=0)throw new Unassessable("Không đọc được file âm thanh. Hãy thu lại.");
        } finally {if(process.isAlive()){process.destroyForcibly();process.waitFor(2,TimeUnit.SECONDS);}}
    }
    static void checkPcm(byte[] pcm) {
        int count=pcm.length/2;
        if(pcm.length%2!=0 || count<5600 || count>128000)
            throw new Unassessable("Bản ghi cần dài từ 0,35 đến 8 giây.");
        var samples=new double[count];double energy=0;int clipped=0;
        for(int i=0;i<count;i++) {
            short value=(short)((pcm[i*2]&255)|(pcm[i*2+1]<<8));samples[i]=value/32768.;
            energy+=samples[i]*samples[i];if(Math.abs(samples[i])>.995)clipped++;
        }
        if(Math.sqrt(energy/count)<.004)throw new Unassessable("Âm quá nhỏ hoặc im lặng. Hãy thu lại.");
        if(clipped>count*.1)throw new Unassessable("Bản ghi bị méo tiếng. Hãy thu lại xa micro hơn.");
        int run=0,longest=0;
        // 30ms windows, 10ms hop: do not demand a 90ms vowel from short /ɪ/.
        for(int start=0;start+480<=count;start+=160) {
            double mean=0;for(int j=0;j<480;j++)mean+=samples[start+j];mean/=480;
            double power=0;for(int j=0;j<480;j++)power+=Math.pow(samples[start+j]-mean,2);
            boolean voiced=false;
            if(Math.sqrt(power/480)>=.004) {
                for(int lag=40;lag<=240 && !voiced;lag+=2) {
                    double cross=0,left=0,right=0;
                    for(int j=lag;j<480;j++) {
                        double a=samples[start+j]-mean,b=samples[start+j-lag]-mean;
                        cross+=a*b;left+=a*a;right+=b*b;
                    }
                    if(cross/Math.sqrt(Math.max(left*right,1e-20))>=.45)voiced=true;
                }
            }
            run=voiced?run+1:0;longest=Math.max(longest,run);
        }
        if(longest<3)throw new Unassessable("Chưa có tiếng nói đủ rõ. Hãy thu lại ở nơi yên tĩnh.");
    }
}
