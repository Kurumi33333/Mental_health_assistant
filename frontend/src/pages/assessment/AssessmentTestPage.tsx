import { Link, useParams } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { StatefulButton } from '@/components/ui/stateful-button';
import { ChevronLeft } from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAssessment } from '@/hooks';
import { EmptyState, LoadingState, PageEntrance, QuestionFlowCard, PageScroll, WarmQuestionIcon } from '@/components/common';

export default function AssessmentTestPage() {
  const { templateId } = useParams<{ templateId: string }>();
  
  // 使用自定义Hook统一管理所有状态
  const assessment = useAssessment({ templateId });

  if (assessment.isLoading) {
    return (
      <MainLayout>
        <LoadingState text="正在加载量表…" />
      </MainLayout>
    );
  }

  if (!assessment.template || !assessment.currentQuestion) {
    return (
      <MainLayout>
        <div className="flex h-full items-center justify-center px-4 py-6">
          <EmptyState
            icon={WarmQuestionIcon}
            title="量表不存在或题目加载失败"
            description="请返回量表列表后重新选择测评。"
            action={(
              <Button asChild variant="cta">
                <Link to="/assessment">返回量表列表</Link>
              </Button>
            )}
          />
        </div>
      </MainLayout>
    );
  }

  const { currentQuestion } = assessment;

  return (
    <MainLayout>
      <PageScroll>
        <div className="mx-auto w-full max-w-3xl px-4 py-6">
          <PageEntrance>
          <div className="mb-6 flex items-center justify-between">
            <Button variant="ghost" onClick={assessment.handleNavigateBack} size="sm">
              <ChevronLeft className="w-4 h-4 mr-2" />
              返回
            </Button>
            <div className="w-20"></div>
          </div>

          <QuestionFlowCard
            title={assessment.template.name}
            stepLabel={`问题 ${assessment.currentQuestionIndex + 1} / ${assessment.template.questions.length}`}
            progress={assessment.progress}
            prompt={`第 ${currentQuestion.question_number} 题`}
            description={currentQuestion.question_text}
            options={currentQuestion.options.map((option) => ({ value: option.value, label: option.label }))}
            currentValue={assessment.currentAnswer}
            answeredCountLabel={`已答 ${assessment.answers.size} / ${assessment.template.questions.length} 题`}
            isAnimating={assessment.isAnimating}
            optionHeight="sm"
            columnsClassName="grid-cols-1"
            onSelect={(value) => assessment.handleAnswerSelect(currentQuestion.id, value)}
            onPrevious={assessment.handlePrevious}
            previousDisabled={assessment.currentQuestionIndex === 0}
            footerHint="选择后会自动进入下一题"
            footerAction={assessment.isLastQuestion ? (
              <StatefulButton
                variant="cta"
                onClick={assessment.handleConfirmSubmit}
                disabled={!assessment.allAnswered}
                status={assessment.isSubmitting ? 'loading' : 'idle'}
                loadingText="提交中…"
              >
                提交测评
              </StatefulButton>
            ) : undefined}
          />

          {/* 确认对话框 */}
          <ConfirmDialog
            open={assessment.isConfirmDialogOpen}
            title={assessment.pendingAction === 'navigate' ? '确认返回' : '确认提交'}
            description={
              assessment.pendingAction === 'navigate'
                ? '您确定要返回吗？未完成的答案将不会被保存。'
                : '您确定要提交测评吗？提交后将无法修改。'
            }
            onConfirm={assessment.handleConfirmAction}
            onCancel={assessment.handleCancelAction}
          />
          </PageEntrance>
        </div>
      </PageScroll>
    </MainLayout>
  );
}

