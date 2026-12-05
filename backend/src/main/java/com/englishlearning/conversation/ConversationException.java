package com.englishlearning.conversation;

final class ConversationException extends RuntimeException {
    final int status;final String code;
    ConversationException(int status,String code,String message){super(message);this.status=status;this.code=code;}
    static ConversationException bad(String message){return new ConversationException(422,"AI_INPUT_INVALID",message);}
    static ConversationException malformed(){return new ConversationException(502,"AI_INVALID_RESPONSE","Hệ thống chưa nhận được phản hồi AI hợp lệ. Hãy thử lại.");}
}
