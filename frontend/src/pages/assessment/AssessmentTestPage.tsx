import { useParams } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ChevronLeft } from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAssessment } from '@/hooks';
import { LoadingState } from '@/components/common';

export default function AssessmentTestPage() {
  const { templateId } = useParams<{ templateId: string }>();
  
  // 使用自定义Hook统一管理所有状态
  const assessment = useAssessment({ templateId });

  if (assessment.isLoading) {
    return (
      <MainLayout>
        <div className="flex-1 flex items-center justify-center">
          <LoadingState />
        </div>
      </MainLayout>
    );
  }

  if (!assessment.template || !assessment.currentQuestion) {
    return null;
  }

  const { currentQuestion } = assessment;

  return (
    <MainLayout>
      <div className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto p-8">
          {/* 标题和进度 */}
          <div className={`mb-8 transition-opacity motion-duration-normal ${assessment.isAnimating ? 'opacity-100' : 'opacity-0'}`}>
            <div className="flex items-center justify-between mb-4">
              <Button variant="ghost" onClick={assessment.handleNavigateBack} size="sm">
                <ChevronLeft className="w-4 h-4 mr-2" />
                返回
              </Button>
              <h1 className="text-xl font-bold">{assessment.template.name}</h1>
              <div className="w-20"></div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-token-body-sm text-muted-foreground">
                <span>问题 {assessment.currentQuestionIndex + 1} / {assessment.template.questions.length}</span>
                <span className="font-medium text-primary">{Math.round(assessment.progress)}%</span>
              </div>
              <Progress value={assessment.progress} className="h-2" />
            </div>
          </div>

          {/* 题目卡片 */}
          <Card className={`mb-8 border border-border transition-opacity motion-duration-normal delay-75 ${assessment.isAnimating ? 'opacity-100' : 'opacity-0'}`}>
            <CardContent className="pt-6 pb-6">
              <div className="mb-6">
                <div className="text-token-body font-semibold mb-4 text-muted-foreground">
                  第 {currentQuestion.question_number} 题
                </div>
                <p className="text-token-body leading-relaxed">
                  {currentQuestion.question_text}
                </p>
              </div>

              {/* 选项 */}
              <div className="space-y-3">
                {currentQuestion.options.map((option) => (
                  <Button
                    key={option.value}
                    type="button"
                    variant="outline"
                    onClick={() => assessment.handleAnswerSelect(currentQuestion.id, option.value)}
                    className={`h-auto w-full justify-start p-4 text-left transition-[background-color,border-color,color] motion-duration-normal ${
                      assessment.currentAnswer === option.value
                        ? 'border-primary bg-primary/10 hover:bg-primary/10'
                        : 'border-border hover:border-primary/40 hover:bg-accent'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-[background-color,border-color] motion-duration-normal ${
                          assessment.currentAnswer === option.value
                            ? 'border-primary bg-primary'
                            : 'border-muted-foreground/30'
                        }`}
                      >
                        {assessment.currentAnswer === option.value && (
                          <div className="h-2.5 w-2.5 rounded-full bg-primary-foreground"></div>
                        )}
                      </div>
                      <span className="flex-1 text-token-body-sm">{option.label}</span>
                    </div>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 导航按钮 */}
          <div className="flex justify-between items-center">
            <Button
              variant="outline"
              onClick={assessment.handlePrevious}
              disabled={assessment.currentQuestionIndex === 0}
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              上一题
            </Button>

            <div className="text-token-body-sm text-muted-foreground">
              已答 <span className="text-primary font-medium">{assessment.answers.size}</span> / {assessment.template.questions.length} 题
            </div>

            {assessment.isLastQuestion && (
              <Button
                variant="cta"
                onClick={assessment.handleConfirmSubmit}
                disabled={!assessment.allAnswered || assessment.isSubmitting}
              >
                {assessment.isSubmitting ? '提交中...' : '提交测评'}
              </Button>
            )}
            
            {!assessment.isLastQuestion && <div className="w-24"></div>}
          </div>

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
        </div>
      </div>
    </MainLayout>
  );
}

