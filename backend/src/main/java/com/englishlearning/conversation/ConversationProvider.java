package com.englishlearning.conversation;
import static com.englishlearning.conversation.ConversationData.*;

interface ConversationProvider {
    boolean configured();
    Feedback turn(Session session,String text,byte[] wav);
    ReportContent report(Session session);
}
