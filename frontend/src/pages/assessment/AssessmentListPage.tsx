import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ClipboardList, AlertCircle } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import { api } from '@/services/api';
import { PageHeader, EmptyState, PageEntrance, EntrancePart, AssessmentCardSkeleton } from '@/components/common';
import { AssessmentCard } from '@/components/assessment';
import { getCategoryIcon } from '@/lib/assessment-constants';

export default function AssessmentListPage() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
  const [showTipsDialog, setShowTipsDialog] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);

  // 使用 useApi Hook 简化数据获取
  const { data: rawTemplates, isLoading, error, refetch } = useApi(
    () => api.getAssessmentTemplates(selectedCategory),
    {
      deps: [selectedCategory],
      onError: (err) => {
        console.error('加载量表失败:', err);
      }
    }
  );

  const templates = rawTemplates || [];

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
      <div className="flex-1 overflow-auto scrollbar-hide">
        <div className="max-w-5xl mx-auto p-8">
          <PageEntrance>
            <PageHeader title="心理自测量表" description="通过标准化的心理量表，了解您的心理健康状态" />

            <div className="flex flex-wrap gap-2 mb-8">
              {[
                { label: '全部', value: undefined },
                { label: '抑郁', value: 'depression' },
                { label: '焦虑', value: 'anxiety' },
                { label: '压力', value: 'stress' }
              ].map((cat) => (
                <Button
                  key={cat.label || 'all'}
                  variant={selectedCategory === cat.value ? "default" : "outline"}
                  size="sm"
                  className="min-w-[64px] rounded-xl font-medium transition-all duration-300"
                  onClick={() => setSelectedCategory(cat.value as any)}
                >
                  {cat.label}
                </Button>
              ))}
            </div>

            <div className="relative min-h-[400px]">
              {isLoading ? (
                <EntrancePart delay={100} type="fade">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-12">
                    {[1, 2, 3, 4].map((i) => (
                      <AssessmentCardSkeleton key={i} />
                    ))}
                  </div>
                </EntrancePart>
              ) : error ? (
                <EntrancePart delay={100} type="fade">
                  <EmptyState
                    icon={AlertCircle}
                    title="加载失败"
                    description={error.message || "无法连接到服务器，请检查网络连接"}
                    action={<Button onClick={() => refetch()}>重试</Button>}
                  />
                </EntrancePart>
              ) : templates.length === 0 ? (
                <EntrancePart delay={100} type="zoom">
                  <EmptyState icon={ClipboardList} title="暂无量表" description="该分类下暂时没有可用的心理量表" />
                </EntrancePart>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-12">
                  {templates.map((template, index) => (
                    <EntrancePart key={template.id} delay={index * 50 + 100}>
                      <AssessmentCard
                        id={template.id}
                        title={template.name}
                        description={template.description}
                        category={template.category}
                        categoryIcon={getCategoryIcon(template.category)}
                        questionCount={template.total_questions}
                        duration="约 2-3 分钟"
                        onStart={handleStartAssessment}
                        index={index}
                      />
                    </EntrancePart>
                  ))}
                </div>
              )}
            </div>
          </PageEntrance>
        </div>
      </div>

      <Dialog open={showTipsDialog} onOpenChange={setShowTipsDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-primary" />
              测评提示
            </DialogTitle>
            <DialogDescription>
              开始测评前，请仔细阅读以下注意事项
            </DialogDescription>
          </DialogHeader>
          <div className="text-left">
            <ul className="space-y-2.5 text-sm text-muted-foreground">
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
          </div>
          <DialogFooter className="sm:justify-end">
            <Button variant="outline" onClick={() => setShowTipsDialog(false)}>取消</Button>
            <Button variant="glow" onClick={handleConfirmStart}>开始答题</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
