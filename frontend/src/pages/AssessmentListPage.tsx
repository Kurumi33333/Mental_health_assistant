import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ClipboardList, Clock, FileText, AlertCircle } from 'lucide-react';
import { api } from '@/services/api';
import type { AssessmentTemplate } from '@/services/api';
import { PageHeader, FadeIn, LoadingState, EmptyState } from '@/components/common';

export default function AssessmentListPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<AssessmentTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
  const [cardsAnimating, setCardsAnimating] = useState(false);
  const [showTipsDialog, setShowTipsDialog] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);

  useEffect(() => {
    let isMounted = true;
    
    const loadTemplatesAsync = async () => {
      setIsLoading(true);
      setCardsAnimating(false);
      try {
        const data = await api.getAssessmentTemplates(selectedCategory);
        if (isMounted) {
          setTemplates(data);
        }
      } catch (error) {
        if (isMounted) {
          console.error('加载量表失败:', error);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
    
    loadTemplatesAsync();
    
    return () => {
      isMounted = false;
    };
  }, [selectedCategory]);

  useEffect(() => {
    // 当数据加载完成后，触发卡片动画
    if (!isLoading && templates.length > 0) {
      setCardsAnimating(false);
      const timer = setTimeout(() => setCardsAnimating(true), 10);
      return () => clearTimeout(timer);
    }
  }, [isLoading, templates.length]);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'depression':
        return '😔';
      case 'anxiety':
        return '😰';
      case 'stress':
        return '😓';
      default:
        return '📋';
    }
  };

  const handleStartAssessment = (templateId: number) => {
    setSelectedTemplateId(templateId);
    setShowTipsDialog(true);
  };

  const handleConfirmStart = () => {
    if (selectedTemplateId) {
      setShowTipsDialog(false);
      navigate(`/assessment/${selectedTemplateId}`);
    }
  };

  return (
    <MainLayout>
      <div className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto p-8">
          {/* 页面标题 */}
          <FadeIn>
            <PageHeader 
              title="心理自测量表" 
              description="通过标准化的心理量表，了解您的心理健康状态" 
            />
          </FadeIn>

          {/* 分类标签 */}
          <FadeIn delay={75}>
            <div className="flex gap-2 mb-8">
            <Button
              variant={selectedCategory === undefined ? "default" : "outline"}
              size="sm"
              className="min-w-[64px] rounded-xl font-medium"
              onClick={() => setSelectedCategory(undefined)}
            >
              全部
            </Button>
            <Button
              variant={selectedCategory === "depression" ? "default" : "outline"}
              size="sm"
              className="min-w-[64px] rounded-xl font-medium"
              onClick={() => setSelectedCategory("depression")}
            >
              抑郁
            </Button>
            <Button
              variant={selectedCategory === "anxiety" ? "default" : "outline"}
              size="sm"
              className="min-w-[64px] rounded-xl font-medium"
              onClick={() => setSelectedCategory("anxiety")}
            >
              焦虑
            </Button>
            <Button
              variant={selectedCategory === "stress" ? "default" : "outline"}
              size="sm"
              className="min-w-[64px] rounded-xl font-medium"
              onClick={() => setSelectedCategory("stress")}
            >
              压力
            </Button>
            </div>
          </FadeIn>

          {/* 加载状态 */}
          {isLoading && <LoadingState text="加载量表中..." />}

          {/* 量表卡片列表 */}
          {!isLoading && templates.length === 0 && (
            <EmptyState 
              icon={ClipboardList}
              title="暂无量表" 
              description="该分类下暂时没有可用的心理量表"
            />
          )}

          {!isLoading && templates.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {templates.map((template, index) => (
                <div
                  key={template.id}
                  className={`${cardsAnimating ? 'opacity-100' : 'opacity-0'}`}
                  style={{ 
                    transition: 'opacity 0.3s ease-out',
                    transitionDelay: `${index * 75}ms`
                  }}
                >
                  <Card 
                    className="glass-card flex flex-col h-full"
                  >
                    <CardHeader>
                      <CardTitle className="flex items-center gap-3 text-lg group-hover:text-primary transition-colors">
                        <span className="text-2xl filter group-hover:brightness-125 transition-all">{getCategoryIcon(template.category)}</span>
                        {template.name}
                      </CardTitle>
                      <CardDescription className="text-sm line-clamp-2">{template.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col justify-end">
                      <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                        <div className="flex items-center gap-1.5 bg-black/[0.03] dark:bg-white/[0.04] px-2 py-1 rounded-md">
                          <Clock className="w-3.5 h-3.5" />
                          <span>约 2-3 分钟</span>
                        </div>
                        <div className="flex items-center gap-1.5 bg-black/[0.03] dark:bg-white/[0.04] px-2 py-1 rounded-md">
                          <FileText className="w-3.5 h-3.5" />
                          <span>{template.total_questions} 道题</span>
                        </div>
                      </div>
                      <Button 
                        className="w-full bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-all duration-300 border border-primary/20 shadow-none hover:shadow-lg hover:shadow-primary/20"
                        onClick={() => handleStartAssessment(template.id)}
                      >
                        <ClipboardList className="w-4 h-4 mr-2" />
                        开始测试
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 测评提示弹窗 */}
      <Dialog open={showTipsDialog} onOpenChange={setShowTipsDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-primary" />
              测评提示
            </DialogTitle>
            <DialogDescription className="text-left pt-4">
              <ul className="space-y-2.5 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  <span>请在安静、放松的环境下完成测评</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  <span>根据最近两周的真实感受作答，没有对错之分</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  <span>选择答案后将自动进入下一题，可随时返回修改</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  <span>测评结果仅供参考，不能替代专业诊断</span>
                </li>
              </ul>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-end">
            <Button
              variant="outline"
              onClick={() => setShowTipsDialog(false)}
            >
              取消
            </Button>
            <Button
              onClick={handleConfirmStart}
            >
              开始答题
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
