/**
 * useAssessment Hook
 * 
 * 统一管理测评页面的复杂状态，包括：
 * - 测评模板加载
 * - 答题进度管理
 * - 答案存储
 * - 提交流程
 * - 确认对话框
 * 
 * 优化效果：7个 useState → 1个 Hook
 */

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/services/api';
import type { AssessmentTemplateDetail, AssessmentSubmit, AssessmentQuestion } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

export interface UseAssessmentOptions {
  templateId: string | undefined;
}

type PendingAction = 'navigate' | 'submit' | null;

export interface UseAssessmentResult {
  // 数据状态
  template: AssessmentTemplateDetail | null;
  currentQuestionIndex: number;
  answers: Map<number, number>;
  
  // 加载状态
  isLoading: boolean;
  isSubmitting: boolean;
  isAnimating: boolean;
  
  // 确认对话框
  isConfirmDialogOpen: boolean;
  pendingAction: PendingAction;
  
  // 计算属性
  currentQuestion: AssessmentQuestion | undefined;
  progress: number;
  currentAnswer: number | undefined;
  isLastQuestion: boolean;
  allAnswered: boolean;
  
  // 操作方法
  handleAnswerSelect: (questionId: number, value: number) => void;
  handlePrevious: () => void;
  handleNext: () => void;
  handleSubmit: () => Promise<void>;
  handleNavigateBack: () => void;
  handleConfirmSubmit: () => void;
  handleConfirmAction: () => void;
  handleCancelAction: () => void;
}

/**
 * 测评状态管理Hook
 * 
 * @example
 * const assessment = useAssessment({ templateId });
 * 
 * // 使用数据
 * console.log(assessment.progress); // 45
 * 
 * // 调用方法
 * assessment.handleAnswerSelect(questionId, value);
 */
export function useAssessment({ templateId }: UseAssessmentOptions): UseAssessmentResult {
  const navigate = useNavigate();
  const { addToast } = useToast();
  
  // 基础状态
  const [template, setTemplate] = useState<AssessmentTemplateDetail | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<number, number>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isConfirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  // 初始化动画
  useEffect(() => {
    const timer = setTimeout(() => setIsAnimating(true), 10);
    return () => clearTimeout(timer);
  }, []);

  // 加载测评模板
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
  }, [templateId, navigate, addToast]);

  // 计算属性
  const currentQuestion = template?.questions[currentQuestionIndex];
  const progress = template 
    ? ((currentQuestionIndex + 1) / template.questions.length) * 100 
    : 0;
  const currentAnswer = currentQuestion ? answers.get(currentQuestion.id) : undefined;
  const isLastQuestion = template 
    ? currentQuestionIndex === template.questions.length - 1 
    : false;
  const allAnswered = template ? answers.size === template.questions.length : false;

  // 选择答案
  const handleAnswerSelect = useCallback((questionId: number, value: number) => {
    setAnswers(prev => {
      const newAnswers = new Map(prev);
      newAnswers.set(questionId, value);
      return newAnswers;
    });
    
    // 自动跳转到下一题
    if (template && currentQuestionIndex < template.questions.length - 1) {
      setTimeout(() => {
        setCurrentQuestionIndex(prev => prev + 1);
      }, 300);
    }
  }, [template, currentQuestionIndex]);

  // 上一题
  const handlePrevious = useCallback(() => {
    setCurrentQuestionIndex(prev => (prev > 0 ? prev - 1 : prev));
  }, []);

  // 下一题
  const handleNext = useCallback(() => {
    if (template && currentQuestionIndex < template.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  }, [template, currentQuestionIndex]);

  // 提交测评
  const handleSubmit = useCallback(async () => {
    if (!template) return;

    // 检查是否所有题目都已作答
    if (answers.size !== template.questions.length) {
      addToast('请完成所有题目', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      // 构建提交数据
      const submitData: AssessmentSubmit = {
        template_id: template.id,
        answers: template.questions.map(q => ({
          question_id: q.id,
          answer_value: answers.get(q.id) || 0
        }))
      };

      const result = await api.submitAssessment(submitData);
      
      // 跳转到结果页面
      navigate(`/assessment/result/${result.id}`);
    } catch (error: unknown) {
      console.error('提交失败:', error);
      const msg = error instanceof Error ? error.message : '提交失败';
      addToast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  }, [template, answers, navigate, addToast]);

  // 返回上一页（显示确认对话框）
  const handleNavigateBack = useCallback(() => {
    setPendingAction('navigate');
    setConfirmDialogOpen(true);
  }, []);

  // 确认提交（显示确认对话框）
  const handleConfirmSubmit = useCallback(() => {
    setPendingAction('submit');
    setConfirmDialogOpen(true);
  }, []);

  // 确认操作
  const handleConfirmAction = useCallback(() => {
    if (pendingAction === 'navigate') {
      navigate('/assessment');
    } else if (pendingAction === 'submit') {
      handleSubmit();
    }
    setConfirmDialogOpen(false);
    setPendingAction(null);
  }, [pendingAction, navigate, handleSubmit]);

  // 取消操作
  const handleCancelAction = useCallback(() => {
    setConfirmDialogOpen(false);
    setPendingAction(null);
  }, []);

  return {
    // 数据状态
    template,
    currentQuestionIndex,
    answers,
    
    // 加载状态
    isLoading,
    isSubmitting,
    isAnimating,
    
    // 确认对话框
    isConfirmDialogOpen,
    pendingAction,
    
    // 计算属性
    currentQuestion,
    progress,
    currentAnswer,
    isLastQuestion,
    allAnswered,
    
    // 操作方法
    handleAnswerSelect,
    handlePrevious,
    handleNext,
    handleSubmit,
    handleNavigateBack,
    handleConfirmSubmit,
    handleConfirmAction,
    handleCancelAction,
  };
}
