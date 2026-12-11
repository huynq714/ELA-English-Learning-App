import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppHeader, AppText, PrimaryButton, ProgressBar, Screen } from '@/components/ui';
import { Icon } from '@/components/icon';
import { LearningScene } from '@/components/learning-scene';
import { useQuizViewModel } from '@/features/quiz/use-quiz-view-model';
import { colors, spacing, radii } from '@/theme/tokens';

export default function QuizScreen() {
  const params = useLocalSearchParams<{ deckId?: string; deckTitle?: string }>();
  const deckId = Array.isArray(params.deckId) ? params.deckId[0] : params.deckId;
  const deckTitle = Array.isArray(params.deckTitle) ? params.deckTitle[0] : params.deckTitle;
  const flow = useQuizViewModel(deckId);
  const { quiz, question, result, pending, error, selected, feedback, unconfirmedOption } = flow;
  const last = quiz && flow.index === quiz.questions.length - 1;
  const checking = unconfirmedOption !== null;
  const choicesLocked = pending || checking || !!feedback;

  const study = () => {
    if (deckId) router.dismissTo({ pathname: '/flashcard', params: { deckId, deckTitle: deckTitle ?? '' } });
    else router.dismissTo('/vocabulary');
  };

  return <Screen testID="screen-quiz" contentStyle={styles.content}
    header={<AppHeader title="Quiz" onBack={study} backDisabled={pending} />}>
    {result ? <>
      <View style={styles.result} testID="quiz-result">
        <AppText variant="sectionLabel" color={colors.primary}>Kết quả bài kiểm tra</AppText>
        <AppText accessibilityRole="header" variant="heading1">{result.passed ? 'Đạt yêu cầu' : 'Chưa đạt'}</AppText>
        <View style={styles.resultHero}>
          <View style={styles.resultScore}><AppText size={64} weight="bold" testID="quiz-result-score">{result.correctCount}<AppText size={24} color={colors.textSupporting}>/{result.totalQuestions}</AppText></AppText>
            <AppText variant="bodySmall" color={colors.textSupporting}>Câu trả lời đúng</AppText></View>
          <LearningScene scene={result.passed ? 'review' : 'words'} width={112} height={112} />
        </View>
        <ProgressBar value={result.totalQuestions ? result.correctCount / result.totalQuestions : 0} />
        <AppText variant="bodySmall" color={colors.textSupporting}>{result.percentage}% câu trả lời đúng</AppText>
        <View style={styles.resultCounts}>
          <View style={styles.resultCount}><Icon name="check" color={colors.success} size={20} /><AppText>{result.correctCount} câu đúng</AppText></View>
          <View style={styles.resultCount}><Icon name="repeat" size={20} /><AppText>{result.totalQuestions - result.correctCount} câu chưa đúng</AppText></View>
        </View>
      </View>
      <AppText color={colors.textSupporting}>
        {result.passed ? 'Bạn đã đạt yêu cầu của bộ từ này.' : 'Ôn lại các từ trong bài vừa làm để mở lượt thi tiếp theo.'}
      </AppText>
      <PrimaryButton title={result.passed ? 'Hoàn thành' : 'Ôn lại Flashcards'}
        onPress={result.passed ? () => router.dismissTo('/vocabulary') : study} />
    </> : question && quiz ? <>
      <AppText weight="semibold" color={colors.textSupporting}>
        Câu {question.questionNo}/{quiz.questions.length} · {quiz.direction === 'EN_TO_VI' ? 'Anh → Việt' : 'Việt → Anh'}
      </AppText>
      <ProgressBar value={question.questionNo / quiz.questions.length} />
      <View style={styles.prompt}>
        <AppText size={15} weight="medium" color={colors.textSupporting}>
          {quiz.direction === 'EN_TO_VI' ? 'Chọn nghĩa tiếng Việt' : 'Chọn từ tiếng Anh'}
        </AppText>
        <AppText accessibilityRole="header" variant="display">{question.prompt}</AppText>
      </View>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {question.options.map((option, index) =>
          <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: selected === index, disabled: choicesLocked }}
            accessibilityLabel={`${String.fromCharCode(65 + index)}. ${option}${feedback?.correctOption === index ? '. Đáp án đúng' : feedback && !feedback.correct && selected === index ? '. Chưa đúng' : ''}`}
            disabled={choicesLocked} onPress={() => void flow.select(index)} style={[
              styles.option, selected === index && styles.selected,
              feedback?.correctOption === index && styles.correctOption,
              feedback && !feedback.correct && selected === index && styles.wrongOption,
            ]}>
            <AppText weight="semibold" color={selected === index ? colors.primary : colors.textSupporting}>
              {String.fromCharCode(65 + index)}
            </AppText>
            <AppText style={styles.optionText}>{option}</AppText>
            {feedback?.correctOption === index ? <Icon name="check" size={20} color={colors.success} />
              : feedback && !feedback.correct && selected === index ? <Icon name="close" size={20} color={colors.error} />
                : <View style={[styles.radio, selected === index && styles.radioSelected]} />}
          </Pressable>
        )}
      </View>
      {feedback && <View accessibilityRole="alert" testID="quiz-answer-feedback"
        style={[styles.feedback, !feedback.correct && styles.wrongFeedback]}>
        <AppText size={14} weight="semibold" color={feedback.correct ? colors.primaryDark : colors.textPrimary}>
          {feedback.correct ? 'Chính xác' : 'Chưa đúng'}
        </AppText>
        <AppText size={14} color={colors.textSupporting}>Đáp án đúng</AppText>
        <AppText size={18} weight="bold">
          {String.fromCharCode(65 + feedback.correctOption)}. {question.options[feedback.correctOption]}
        </AppText>
      </View>}
      {error && <AppText accessibilityRole="alert" color={colors.error}>{error}</AppText>}
      {unconfirmedOption !== null
        ? <PrimaryButton title={pending ? 'Đang kiểm tra…' : 'Thử kiểm tra lại'}
          testID="quiz-answer-retry" disabled={pending} onPress={() => void flow.select(unconfirmedOption)} />
        : <PrimaryButton title={pending ? 'Đang nộp…' : last ? (error ? 'Thử nộp lại' : 'Nộp bài') : 'Tiếp theo'}
          testID="quiz-advance" disabled={!feedback || pending} onPress={() => void flow.advance()} />}
      {flow.index > 0 && <Pressable accessibilityRole="button" disabled={pending || checking} onPress={flow.previous} style={styles.link}>
        <AppText color={colors.primary}>Câu trước</AppText>
      </Pressable>}
    </> : <>
      <View style={styles.panel}>
        <LearningScene scene="words" width={136} height={104} />
        <AppText accessibilityRole="header" size={24} weight="bold">{deckTitle || 'Kiểm tra từ vựng'}</AppText>
        <AppText color={colors.textSupporting}>5 câu trắc nghiệm · Đạt từ 3 câu đúng</AppText>
      </View>
      {(error || !deckId) && <AppText accessibilityRole="alert" color={colors.error}>
        {error || 'Hãy mở Quiz từ bộ từ đang học.'}
      </AppText>}
      <PrimaryButton title={pending ? 'Đang tải…' : error ? 'Thử lại' : 'Bắt đầu'}
        testID="quiz-start" disabled={pending || !deckId} onPress={() => void flow.start()} />
    </>}
  </Screen>;
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.xl },
  result: { gap: spacing.lg, paddingTop: spacing.sm },
  resultHero: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, paddingVertical: spacing.lg },
  resultScore: { minWidth: 0, gap: spacing.xs },
  resultCounts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg, paddingVertical: spacing.lg,
    borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border },
  resultCount: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  panel: { gap: spacing.lg, paddingVertical: spacing['2xl'], borderBottomWidth: 1, borderColor: colors.border },
  pass: { backgroundColor: colors.successSurface, padding: spacing['2xl'], borderRadius: radii['2xl'], alignItems: 'center' },
  fail: { backgroundColor: colors.surface, padding: spacing['2xl'], borderRadius: radii['2xl'], alignItems: 'center' },
  prompt: { gap: spacing.md, padding: spacing.lg, borderRadius: radii.lg, backgroundColor: colors.primarySurface },
  options: { gap: spacing.md },
  option: { minHeight: 64, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md,
    gap: spacing.md, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface },
  optionText: { flex: 1 },
  radio: { width: 20, height: 20, borderRadius: radii.md, borderWidth: 1.5, borderColor: colors.muted },
  radioSelected: { borderColor: colors.primary, borderWidth: 6 },
  selected: { backgroundColor: colors.primarySurface, borderColor: colors.primary },
  correctOption: { backgroundColor: colors.successSurface, borderColor: colors.success },
  wrongOption: { backgroundColor: colors.errorSurface, borderColor: colors.error },
  feedback: { padding: spacing.lg, gap: spacing.sm, borderLeftWidth: 3,
    backgroundColor: colors.surfaceSecondary, borderColor: colors.success },
  wrongFeedback: { borderColor: colors.error },
  link: { minHeight: 48, minWidth: 48, paddingHorizontal: spacing.xs, justifyContent: 'center', alignItems: 'center' },
});
