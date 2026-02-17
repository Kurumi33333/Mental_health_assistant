import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, AlertCircle, ArrowLeft, FileText } from 'lucide-react';
import { api } from '@/services/api';
import type { AssessmentResultDetail } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader, FadeIn, LoadingState } from '@/components/common';
import { formatDate } from '@/lib/helpers';

export default function AssessmentResultPage() {
  const { resultId } = useParams<{ resultId: string }>();
  const navigate = useNavigate();
  const { addToast } = useToast();
  
  const [result, setResult] = useState<AssessmentResultDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    if (resultId) {
      const loadResultAsync = async () => {
        setIsLoading(true);
        try {
          const data = await api.getAssessmentResultDetail(parseInt(resultId));
          if (isMounted) {
            setResult(data);
          }
        } catch (error) {
          if (isMounted) {
            console.error('加载结果失败:', error);
            addToast('加载结果失败', 'error');
            navigate('/assessment');
          }
        } finally {
          if (isMounted) {
            setIsLoading(false);
          }
        }
      };
      loadResultAsync();
    }
    
    return () => {
      isMounted = false;
    };
  }, [resultId, navigate]);

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'normal': return 'text-green-600 border-green-600';
      case 'mild': return 'text-blue-600 border-blue-600';
      case 'moderate': return 'text-yellow-600 border-yellow-600';
      case 'moderately-severe': return 'text-orange-600 border-orange-600';
      case 'severe': return 'text-red-600 border-red-600';
      default: return 'text-gray-600 border-gray-600';
    }
  };

  const getLevelText = (level: string) => {
    const levels: Record<string, string> = {
      'normal': '正常',
      'mild': '轻度',
      'moderate': '中度',
      'moderately-severe': '中重度',
      'severe': '重度',
      'minimal': '最小',
    };
    return levels[level] || level;
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex-1 flex items-center justify-center">
          <LoadingState text="加载结果中..." />
        </div>
      </MainLayout>
    );
  }

  if (!result) {
    return null;
  }

  const maxScore = result.template_name.includes('PHQ-9') ? 27 : 21;
  const scorePercentage = (result.total_score / maxScore) * 100;

  return (
    <MainLayout>
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-8">
          {/* 返回按钮 */}
          <FadeIn>
            <Button variant="ghost" onClick={() => navigate('/assessment')} className="mb-6" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              返回量表列表
            </Button>
          </FadeIn>

          {/* 标题 */}
          <FadeIn>
            <PageHeader 
              title="测评结果"
              description={`完成时间：${formatDate(result.completed_at, 'datetime')}`}
            />
          </FadeIn>

          {/* 分数卡片 */}
          <FadeIn delay={75}>
          <Card className="mb-8 border-2 border-border">
            <CardContent className="pt-8 pb-8">
              <div className="text-center">
                <div className="text-sm text-muted-foreground mb-3">
                  {result.template_name}
                </div>
                <div className="text-6xl font-bold mb-6">
                  {result.total_score}
                  <span className="text-xl text-muted-foreground ml-2">/ {maxScore}</span>
                </div>
                
                {/* 进度条 */}
                <div className="max-w-md mx-auto mb-6">
                  <div className="h-3 bg-muted rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-500 ${
                        scorePercentage > 66 ? 'bg-red-500' :
                        scorePercentage > 33 ? 'bg-yellow-500' :
                        'bg-green-500'
                      }`}
                      style={{ width: `${scorePercentage}%` }}
                    ></div>
                  </div>
                </div>

                {/* 等级标签 */}
                <div className="inline-flex items-center gap-2 px-6 py-3 rounded-full border-2">
                  <span className={`text-xl font-semibold ${getLevelColor(result.result_level)}`}>
                    {getLevelText(result.result_level)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
          </FadeIn>

          {/* 结果解释 */}
          <FadeIn delay={150}>
          <Card className="mb-6 border border-border">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3 mb-3">
                <AlertCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <h2 className="text-lg font-semibold mb-3">结果解释</h2>
                  <p className="text-muted-foreground leading-relaxed text-sm">
                    {result.interpretation}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          </FadeIn>

          {/* 建议 */}
          {result.recommendations && result.recommendations.length > 0 && (
            <FadeIn delay={200}>
            <Card className="mb-6 border border-border">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3 mb-4">
                  <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <h2 className="text-lg font-semibold mb-4">专业建议</h2>
                    <div className="space-y-3">
                      {result.recommendations.map((rec, index) => (
                        <div key={index} className="flex items-start gap-3">
                          <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <span className="text-xs font-semibold text-primary">{index + 1}</span>
                          </div>
                          <p className="text-muted-foreground leading-relaxed flex-1 text-sm">{rec}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            </FadeIn>
          )}

          {/* 答题详情 */}
          <FadeIn delay={300}>
          <Card className="mb-6 border border-border">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3 mb-4">
                <FileText className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <h2 className="text-lg font-semibold">答题详情</h2>
              </div>
              <div className="space-y-3">
                {result.answers.map((answer) => (
                  <div key={answer.question_id} className="border-l-2 border-primary/20 pl-4 py-2">
                    <div className="font-medium mb-1 text-sm text-muted-foreground">
                      第 {answer.question_number} 题
                    </div>
                    <div className="text-sm mb-2">
                      {answer.question_text}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">您的回答：</span>
                      <span className="font-semibold text-primary text-sm">
                        {answer.answer_label} ({answer.answer_value}分)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          </FadeIn>

          {/* 操作按钮 */}
          <FadeIn delay={350}>
            <div className="flex gap-4 justify-center mb-6">
              <Button variant="outline" onClick={() => navigate('/assessment')}>
                查看其他量表
              </Button>
              <Button variant="glow" onClick={() => navigate(`/assessment/${result.template_id}`)}>
                重新测评
              </Button>
            </div>
          </FadeIn>

          {/* 免责声明 */}
          <FadeIn delay={400}>
            <Card className="bg-muted/30 border-border">
            <CardContent className="pt-6">
              <div className="text-sm text-muted-foreground space-y-2">
                <p className="font-semibold text-foreground flex items-start gap-2">
                  <span className="text-lg">⚠️</span>
                  重要提示
                </p>
                <ul className="list-disc list-inside space-y-1.5 ml-6 text-xs">
                  <li>本测评结果仅供参考，不能代替专业诊断</li>
                  <li>如果您感到困扰或情况持续，建议咨询专业心理咨询师或医生</li>
                  <li>心理健康问题是可以得到帮助的，请不要犹豫寻求支持</li>
                </ul>
              </div>
            </CardContent>
          </Card>
          </FadeIn>
        </div>
      </div>
    </MainLayout>
  );
}
