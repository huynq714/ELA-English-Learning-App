package com.englishlearning.conversation;

import org.springframework.stereotype.Component;
import java.nio.file.*;
import java.nio.*;
import java.util.*;
import java.util.concurrent.*;

@Component
class ConversationAudio {
    private final Semaphore capacity=new Semaphore(2);
    byte[] normalize(byte[] input){
        if(input.length==0 || input.length>8*1024*1024)throw ConversationException.bad("Bản ghi cần có dữ liệu và nhỏ hơn 8 MiB.");
        if(!recognized(input))throw ConversationException.bad("Định dạng ghi âm không được hỗ trợ. Hãy thu lại bằng ứng dụng.");
        if(!capacity.tryAcquire())throw new ConversationException(429,"AI_BUSY","Đang xử lý âm thanh. Hãy thử lại.");
        Path dir=null;
        try {
            dir=Files.createTempDirectory("ela-conversation-");var source=dir.resolve("input.audio");var out=dir.resolve("decoded.pcm");
            Files.write(source,input);
            var command=List.of("ffmpeg","-v","error","-nostdin","-protocol_whitelist","file,pipe",
                "-format_whitelist","wav,mov,mp3,ogg,matroska,webm","-threads","1","-i",source.toString(),"-t","60.1","-ar","16000","-ac","1","-f","s16le",out.toString());
            var process=new ProcessBuilder(command).redirectOutput(ProcessBuilder.Redirect.DISCARD).redirectError(ProcessBuilder.Redirect.DISCARD).start();
            try {if(!process.waitFor(20,TimeUnit.SECONDS) || process.exitValue()!=0)throw ConversationException.bad("Không đọc được bản ghi hoặc audio quá phức tạp. Hãy thu lại.");}
            finally{if(process.isAlive()){process.destroyForcibly();process.waitFor(2,TimeUnit.SECONDS);}}
            var pcm=Files.readAllBytes(out);checkPcm(pcm);return wav(pcm);
        } catch(ConversationException e){throw e;}
        catch(java.io.IOException e){throw new ConversationException(503,"AI_AUDIO_TOOL_UNAVAILABLE","Backend chưa xử lý được audio. Cần kiểm tra FFmpeg.");}
        catch(InterruptedException e){Thread.currentThread().interrupt();throw new ConversationException(503,"AI_INTERRUPTED","Xử lý âm thanh bị gián đoạn.");}
        finally{if(dir!=null){for(var name:List.of("input.audio","decoded.pcm"))try{Files.deleteIfExists(dir.resolve(name));}catch(Exception ignored){}try{Files.deleteIfExists(dir);}catch(Exception ignored){}}capacity.release();}
    }
    static boolean recognized(byte[] b){
        if(b.length<12)return false;
        var head=new String(b,0,12,java.nio.charset.StandardCharsets.ISO_8859_1);
        return (head.startsWith("RIFF") && head.substring(8).equals("WAVE")) || head.substring(4,8).equals("ftyp")
            || head.startsWith("OggS") || head.startsWith("ID3") || (b[0]&255)==255 && (b[1]&224)==224
            || (b[0]&255)==0x1a && (b[1]&255)==0x45 && (b[2]&255)==0xdf && (b[3]&255)==0xa3;
    }
    static void checkPcm(byte[] pcm){
        int count=pcm.length/2;if(pcm.length%2!=0 || count<5600 || count>960000)throw ConversationException.bad("Bản ghi cần dài từ 0,35 đến 60 giây.");
        double energy=0;int clipped=0;
        for(int i=0;i<count;i++){double x=(short)((pcm[2*i]&255)|(pcm[2*i+1]<<8))/32768.;energy+=x*x;if(Math.abs(x)>.995)clipped++;}
        if(Math.sqrt(energy/count)<.003)throw new ConversationException(422,"AI_UNASSESSABLE","Âm quá nhỏ hoặc im lặng. Hãy thu lại.");
        if(clipped>count*.1)throw new ConversationException(422,"AI_UNASSESSABLE","Bản ghi bị méo tiếng. Hãy thu lại xa micro hơn.");
        // This is an amplitude check, not a speech/noise classifier. Gemini must still validate intelligible speech.
    }
    static byte[] wav(byte[] pcm){return ByteBuffer.allocate(44+pcm.length).order(ByteOrder.LITTLE_ENDIAN)
        .put("RIFF".getBytes()).putInt(36+pcm.length).put("WAVEfmt ".getBytes()).putInt(16).putShort((short)1).putShort((short)1)
        .putInt(16000).putInt(32000).putShort((short)2).putShort((short)16).put("data".getBytes()).putInt(pcm.length).put(pcm).array();}
}
