import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectService, formService } from '../../services';
import { Project, FormSchema } from '../../types';
import { useToast } from '../../context/ToastContext';
import { 
  ArrowLeft, LayoutDashboard, Edit3, Table, MapPin, 
  BarChart3, Download, Users, Webhook, Sparkles, 
  ExternalLink, Share2, Globe, Link2 
} from 'lucide-react';
import { Badge, Button } from '../../components/ui';

// Sub Tabs
import { OverviewTab } from '../../components/project-tabs/OverviewTab';
import { FormBuilderTab } from '../../components/project-tabs/FormBuilderTab';
import { DataSubmissionsTab } from '../../components/project-tabs/DataSubmissionsTab';
import { MapViewTab } from '../../components/project-tabs/MapViewTab';
import { ReportsTab } from '../../components/project-tabs/ReportsTab';
import { DownloadsTab } from '../../components/project-tabs/DownloadsTab';
import { SharingTab } from '../../components/project-tabs/SharingTab';
import { WebhooksTab } from '../../components/project-tabs/WebhooksTab';
import { AiStudioTab } from '../../components/project-tabs/AiStudioTab';
import { DataAttachmentsTab } from '../../components/project-tabs/DataAttachmentsTab';

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { error } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [schema, setSchema] = useState<FormSchema | null>(null);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [isLoading, setIsLoading] = useState(true);

  const loadProject = async () => {
    if (!id) return;
    setIsLoading(true);
    const proj = await projectService.getProjectById(id);
    if (!proj) {
      error('Không tìm thấy dự án');
      navigate('/dashboard');
      return;
    }
    const formSchema = await formService.getSchema(id);
    setProject(proj);
    setSchema(formSchema);
    setIsLoading(false);
  };

  useEffect(() => {
    loadProject();
  }, [id]);

  if (isLoading || !project || !schema) {
    return (
      <div className="py-20 text-center text-xs text-slate-500">
        Đang tải dữ liệu dự án...
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'builder', label: 'Form Builder', icon: Edit3, badge: schema.questions.length },
    { id: 'data', label: 'Dữ liệu', icon: Table, badge: project.submissionCount },
    { id: 'map', label: 'Bản đồ GPS', icon: MapPin },
    { id: 'reports', label: 'Thống kê', icon: BarChart3 },
    { id: 'downloads', label: 'Tải về & Xuất', icon: Download },
    { id: 'attachments', label: 'Dữ liệu Đính kèm', icon: Link2 },
    { id: 'sharing', label: 'Phân quyền', icon: Users },
    { id: 'webhooks', label: 'Webhooks', icon: Webhook },
    { id: 'ai', label: 'AI Studio', icon: Sparkles },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              title="Quay lại danh sách"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">{project.title}</h1>
                <Badge
                  variant={
                    project.status === 'deployed'
                      ? 'success'
                      : project.status === 'draft'
                      ? 'warning'
                      : 'neutral'
                  }
                >
                  {project.status === 'deployed' ? 'Đang hoạt động' : 'Bản nháp'}
                </Badge>
                <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                  {schema.version}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">{project.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            {project.status === 'deployed' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => window.open(`/forms/${project.id}/fill`, '_blank')}
                leftIcon={<ExternalLink className="w-4 h-4" />}
                className="text-xs shadow-sm"
              >
                Mở Form Khảo sát
              </Button>
            )}
          </div>
        </div>

        {/* Tab Navigation Navigation */}
        <div className="flex items-center gap-1 border-t border-slate-100 pt-3 overflow-x-auto">
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                id={`project-tab-${t.id}`}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 border border-primary-200'
                    : 'text-slate-600 hover:bg-slate-100 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-primary-600' : 'text-slate-400'}`} />
                <span>{t.label}</span>
                {t.badge !== undefined && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isActive ? 'bg-primary-600 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Contents */}
      {activeTab === 'overview' && (
        <OverviewTab
          project={project}
          schema={schema}
          onNavigateToBuilder={() => setActiveTab('builder')}
          onNavigateToData={() => setActiveTab('data')}
        />
      )}

      {activeTab === 'builder' && (
        <FormBuilderTab
          project={project}
          schema={schema}
          onSchemaUpdated={(newSchema) => {
            setSchema(newSchema);
            setProject(prev => prev ? { ...prev, formVersion: newSchema.version } : prev);
          }}
        />
      )}

      {activeTab === 'data' && <DataSubmissionsTab project={project} schema={schema} />}

      {activeTab === 'map' && <MapViewTab project={project} schema={schema} />}

      {activeTab === 'reports' && <ReportsTab project={project} />}

      {activeTab === 'downloads' && <DownloadsTab project={project} />}

      {activeTab === 'attachments' && <DataAttachmentsTab project={project} schema={schema} />}

      {activeTab === 'sharing' && <SharingTab project={project} />}

      {activeTab === 'webhooks' && <WebhooksTab project={project} />}

      {activeTab === 'ai' && <AiStudioTab project={project} />}
    </div>
  );
};

