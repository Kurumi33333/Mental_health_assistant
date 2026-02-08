import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ChevronLeft } from 'lucide-react';
import { api } from '@/services/api';
import type { AssessmentTemplateDetail } from '@/services/api';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/contexts/ToastContext';
import { LoadingState } from '@/components/common';

export default function AssessmentTestPage() {
  const { templateId } = useParams<{ templateId: string }>();
  const navigate = useNavigate();
  const { addToast } = useToast();
  
  const [template, setTemplate] = useState<AssessmentTemplateDetail | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<number, number>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isConfirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<'navigate' | 'submit' | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setIsAnimating(true), 10);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let isMounted = true;
    
    if (templateId) {
      const loadTemplateAsync = async () => {
        setIsLoading(true);
        try {
          const data = await api.getAssessmentTemplateDetail(parseInt(templateId));
          if (isMounted) {
            setTemplate(data);
          }
        } catch (error) {
          if (isMounted) {
            console.error('加载量表失败:', error);
            addToast('加载量表失败', 'error');
            navigate('/assessment');
          }
        } finally {
          if (isMounted) {
            setIsLoading(false);
          }
        }
      };
      loadTemplateAsync();
    }
    
    return () => {
      isMounted = false;
    };
  }, [templateId, navigate]);

  const handleAnswerSelect = (questionId: number, value: number) => {
    const newAnswers = new Map(answers);
    newAnswers.set(questionId, value);
    setAnswers(newAnswers);
    
    // 自动跳转到下一题
    if (template && currentQuestionIndex < template.questions.length - 1) {
      setTimeout(() => {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
      }, 300);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = async () => {
    if (!template) return;

    // 检查是否所有题目都已作答
    if (answers.size !== template.questions.length) {
      addToast('请完成所有题目', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      // 构建提交数据
      const submitData = {
        template_id: template.id,
        answers: template.questions.map(q => ({
          question_id: q.id,
          answer_value: answers.get(q.id) || 0
        }))
      };

      const result = await api.submitAssessment(submitData);
      
      // 跳转到结果页面
      navigate(`/assessment/result/${result.id}`);
    } catch (error: any) {
      console.error('提交失败:', error);
      addToast(error.message || '提交失败', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNavigateBack = () => {
    setPendingAction('navigate');
    setConfirmDialogOpen(true);
  };

  const handleConfirmSubmit = () => {
    setPendingAction('submit');
    setConfirmDialogOpen(true);
  };

  const handleConfirmAction = () => {
    if (pendingAction === 'navigate') {
      navigate('/assessment');
    } else if (pendingAction === 'submit') {
      handleSubmit();
    }
    setConfirmDialogOpen(false);
    setPendingAction(null);
  };

  const handleCancelAction = () => {
    setConfirmDialogOpen(false);
    setPendingAction(null);
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex-1 flex items-center justify-center">
          <LoadingState />
        </div>
      </MainLayout>
    );
  }

  if (!template) {
    return null;
  }

  const currentQuestion = template.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / template.questions.length) * 100;
  const currentAnswer = answers.get(currentQuestion.id);
  const isLastQuestion = currentQuestionIndex === template.questions.length - 1;
  const allAnswered = answers.size === template.questions.length;

  return (
    <MainLayout>
      <div className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto p-8">
          {/* 标题和进度 */}
          <div className={`mb-8 transition-opacity duration-300 ${isAnimating ? 'opacity-100' : 'opacity-0'}`}>
            <div className="flex items-center justify-between mb-4">
              <Button variant="ghost" onClick={handleNavigateBack} size="sm">
                <ChevronLeft className="w-4 h-4 mr-2" />
                返回
              </Button>
              <h1 className="text-xl font-bold">{template.name}</h1>
              <div className="w-20"></div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>问题 {currentQuestionIndex + 1} / {template.questions.length}</span>
                <span className="font-medium text-primary">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </div>

          {/* 题目卡片 */}
          <Card className={`mb-8 border border-border transition-opacity duration-300 delay-75 ${isAnimating ? 'opacity-100' : 'opacity-0'}`}>
            <CardContent className="pt-6 pb-6">
              <div className="mb-6">
                <div className="text-base font-semibold mb-4 text-muted-foreground">
                  第 {currentQuestion.question_number} 题
                </div>
                <p className="text-base leading-relaxed">
                  {currentQuestion.question_text}
                </p>
              </div>

              {/* 选项 */}
              <div className="space-y-3">
                {currentQuestion.options.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => handleAnswerSelect(currentQuestion.id, option.value)}
                    className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                      currentAnswer === option.value
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:border-primary/40 hover:bg-accent'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                          currentAnswer === option.value
                            ? 'border-primary bg-primary'
                            : 'border-muted-foreground/30'
                        }`}
                      >
                        {currentAnswer === option.value && (
                          <div className="w-2.5 h-2.5 rounded-full bg-white"></div>
                        )}
                      </div>
                      <span className="flex-1 text-sm">{option.label}</span>
                      <span className="text-xs text-muted-foreground font-medium">
                        {option.value}分
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 导航按钮 */}
          <div className="flex justify-between items-center">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentQuestionIndex === 0}
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              上一题
            </Button>

            <div className="text-sm text-muted-foreground">
              已答 <span className="text-primary font-medium">{answers.size}</span> / {template.questions.length} 题
            </div>

            {isLastQuestion && (
              <Button
                onClick={handleConfirmSubmit}
                disabled={!allAnswered || isSubmitting}
              >
                {isSubmitting ? '提交中...' : '提交测评'}
              </Button>
            )}
            
            {!isLastQuestion && <div className="w-24"></div>}
          </div>

          {/* 确认对话框 */}
          <ConfirmDialog
            open={isConfirmDialogOpen}
            title={pendingAction === 'navigate' ? '确认返回' : '确认提交'}
            description={
              pendingAction === 'navigate'
                ? '您确定要返回吗？未完成的答案将不会被保存。'
                : '您确定要提交测评吗？提交后将无法修改。'
            }
            onConfirm={handleConfirmAction}
            onCancel={handleCancelAction}
          />
        </div>
      </div>
    </MainLayout>
  );
}
