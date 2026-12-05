import test from 'node:test';
import assert from 'node:assert/strict';
import { feedbackIsValid,sessionIsValid,sameTurn } from '../../src/features/conversation/contracts.ts';
import { keyboardOverlap } from '../../src/features/conversation/keyboard-inset.ts';
const feedback={aiReply:'What do you like?',originalSentence:'I like tea.',suggestedSentence:'I like tea.',explanationVi:'Câu rõ nghĩa.',grammarIssues:[],vocabularySuggestions:[],validTurn:true};
const session={id:'fixture',mode:'FREE_TALK',level:'A2',title:'Free Talk',createdAt:'2026-12-05T00:00:00Z',history:[{role:'ai',text:'Configured opening.'}],feedback:[],validLearnerTurnCount:0,status:'ACTIVE',finalReport:null};
test('session restoration and turn count are consistent',()=>{
  assert.ok(sessionIsValid(session));
  assert.equal(sessionIsValid({...session,validLearnerTurnCount:1}),false);
  assert.ok(sessionIsValid({...session,validLearnerTurnCount:1,feedback:[feedback]}));
  assert.equal(sessionIsValid({...session,createdAt:'invalid'}),false);
});
test('malformed feedback and missing collections do not reach the view',()=>{
  assert.ok(feedbackIsValid(feedback));
  for(const change of [{grammarIssues:null},{vocabularySuggestions:[null]},{originalSentence:''},{validTurn:false},{grammarIssues:[{}]}])
    assert.equal(feedbackIsValid({...feedback,...change}),false);
});
test('retry binds session, text and audio to the existing request',()=>{
  const pending={sessionId:'a',requestId:'same-id',text:'hello'};
  assert.equal(sameTurn(pending,'a','hello'),true);
  assert.equal(sameTurn(pending,'b','hello'),false);
  assert.equal(sameTurn(pending,'a','changed'),false);
  assert.equal(sameTurn(pending,'a',undefined,'file:///new.m4a'),false);
});
test('completed report must match actual learner count',()=>{
  assert.equal(sessionIsValid({...session,status:'COMPLETED',finalReport:{strengths:[],improvements:[],vocabulary:[],turnCount:5}}),false);
});
test('iOS keyboard overlap excludes the safe area and Android resize is not counted twice',()=>{
  assert.equal(keyboardOverlap(47,763,520),290);
  assert.equal(keyboardOverlap(47,473,520),0);
  assert.equal(keyboardOverlap(47,763,null),0);
  assert.equal(keyboardOverlap(47,763,844),0);
  assert.equal(keyboardOverlap(47,763,10),763);
  assert.equal(keyboardOverlap(NaN,763,520),0);
});
