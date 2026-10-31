import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Library, Search, Plus, Filter, Copy, Eye, FolderPlus, 
  Droplets, HeartPulse, Sprout, ShieldAlert, Users, Trash2, 
  Layers, CheckCircle2, Bookmark, Folder, Tag, Sparkles
} from 'lucide-react';
import { Button, Badge, Card, Modal } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { projectService, formService, libraryService } from '../services';
import { useOrg } from '../context/OrgContext';
import { LibraryTemplate, LibraryQuestionBlock, LibraryCollection, Question } from '../types';

export const FormLibraryPage: React.FC = () => {
  const navigate = useNavigate();
  const { success, error } = useToast();
  const { currentOrg } = useOrg();

  const [activeTab, setActiveTab] = useState<'templates' | 'blocks' | 'collections'>('templates');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('all');

  const [templates, setTemplates] = useState<LibraryTemplate[]>([]);
  const [blocks, setBlocks] = useState<LibraryQuestionBlock[]>([]);
  const [collections, setCollections] = useState<LibraryCollection[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals state
  const [selectedTemplate, setSelectedTemplate] = useState<LibraryTemplate | null>(null);
  const [previewBlock, setPreviewBlock] = useState<LibraryQuestionBlock | null>(null);
  const [isUseModalOpen, setIsUseModalOpen] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [isCreatingProject, setIsCreatingProject] = useState(false);

  // New Collection Modal
  const [isCreateColModalOpen, setIsCreateColModalOpen] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [newColColor, setNewColColor] = useState('#0284c7');

  // New Block Modal
  const [isCreateBlockModalOpen, setIsCreateBlockModalOpen] = useState(false);
  const [newBlockTitle, setNewBlockTitle] = useState('');
  const [newBlockCategory, setNewBlockCategory] = useState('Chung');
  const [newBlockDesc, setNewBlockDesc] = useState('');
  const [newBlockTags, setNewBlockTags] = useState('');

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [tmpls, blks, cols] = await Promise.all([
        libraryService.getTemplates(),
        libraryService.getBlocks(),
        libraryService.getCollections(),
      ]);
      setTemplates(tmpls);
      setBlocks(blks);
      setCollections(cols);
    } catch {
      error('Lỗi khi tải dữ liệu thư viện');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getTemplateIcon = (cat: string) => {
    switch (cat) {
      case 'wash': return Droplets;
      case 'agriculture': return Sprout;
      case 'health': return HeartPulse;
      case 'emergency': return ShieldAlert;
      case 'demographics': return Users;
      default: return Library;
    }
  };

  const filteredTemplates = templates.filter(t => {
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase()) || 
                        t.description.toLowerCase().includes(search.toLowerCase());
    const matchCategory = selectedCategory === 'all' || t.category === selectedCategory;
    return matchSearch && matchCategory;
  });

  const filteredBlocks = blocks.filter(b => {
    const matchSearch = b.title.toLowerCase().includes(search.toLowerCase()) || 
                        b.description.toLowerCase().includes(search.toLowerCase()) ||
                        b.tags.some(tag => tag.toLowerCase().includes(search.toLowerCase()));
    const matchCol = selectedCollectionId === 'all' || b.collectionId === selectedCollectionId;
    return matchSearch && matchCol;
  });

  const handleOpenUseTemplate = (tmpl: LibraryTemplate) => {
    setSelectedTemplate(tmpl);
    setNewProjectTitle(`${tmpl.title} (Áp dụng)`);
    setIsUseModalOpen(true);
  };

  const handleCreateFromTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate || !newProjectTitle.trim()) return;

    setIsCreatingProject(true);
    try {
      const newProj = await projectService.createProject(
        newProjectTitle,
        selectedTemplate.description,
        selectedTemplate.category as any,
        currentOrg?.id || 'org-1'
      );

      // Deep clone schema questions & choiceLists
      const clonedQuestions: Question[] = selectedTemplate.questions.map((q, idx) => ({
        ...q,
        id: `q-${Date.now()}-${idx + 1}`,
        order: idx + 1,
      }));

      await formService.saveSchema(newProj.id, {
        id: `form-${newProj.id}`,
        projectId: newProj.id,
        title: selectedTemplate.title,
        version: 'v1.0.0',
        defaultLanguage: 'vi',
        languages: selectedTemplate.languages || ['vi', 'en'],
        choiceLists: selectedTemplate.choiceLists || {},
        questions: clonedQuestions,
        updatedAt: new Date().toISOString(),
      });

      setIsCreatingProject(false);
      setIsUseModalOpen(false);
      success('Khởi tạo dự án từ mẫu thành công!', newProj.title);
      navigate(`/projects/${newProj.id}`);
    } catch {
      setIsCreatingProject(false);
      error('Lỗi khi áp dụng mẫu');
    }
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    try {
      await libraryService.createCollection(newColName, newColDesc, newColColor);
      setNewColName('');
      setNewColDesc('');
      setIsCreateColModalOpen(false);
      await loadData();
      success('Tạo bộ sưu tập thành công', newColName);
    } catch {
      error('Lỗi khi tạo bộ sưu tập');
    }
  };

  const handleDeleteCollection = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa bộ sưu tập "${name}"?`)) return;
    try {
      await libraryService.deleteCollection(id);
      await loadData();
      success('Đã xóa bộ sưu tập', name);
    } catch {
      error('Lỗi khi xóa bộ sưu tập');
    }
  };

  const handleCreateCustomBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlockTitle.trim()) return;
    try {
      const tags = newBlockTags.split(',').map(t => t.trim()).filter(Boolean);
      await libraryService.saveCustomBlock({
        title: newBlockTitle,
        category: newBlockCategory,
        description: newBlockDesc,
        tags: tags.length > 0 ? tags : ['Tùy chỉnh'],
        questionCount: 2,
        collectionId: selectedCollectionId !== 'all' ? selectedCollectionId : undefined,
        questions: [
          { id: 'q-custom-1', name: 'custom_code', type: 'text', label: { vi: 'Mã theo dõi hiện trường', en: 'Field Code' }, required: true, order: 1 },
          { id: 'q-custom-2', name: 'custom_note', type: 'text', label: { vi: 'Ghi chú bổ sung', en: 'Notes' }, required: false, order: 2 },
        ],
      });
      setNewBlockTitle('');
      setNewBlockDesc('');
      setNewBlockTags('');
      setIsCreateBlockModalOpen(false);
      await loadData();
      success('Đã tạo khối câu hỏi mới thành công', newBlockTitle);
    } catch {
      error('Lỗi khi tạo khối câu hỏi');
    }
  };

  const handleDeleteBlock = async (id: string, title: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa khối "${title}" khỏi thư viện?`)) return;
    try {
      await libraryService.deleteCustomBlock(id);
      await loadData();
      success('Đã xóa khối câu hỏi', title);
    } catch {
      error('Lỗi khi xóa khối câu hỏi');
    }
  };

  const handleCopyBlockQuestions = (block: LibraryQuestionBlock) => {
    navigator.clipboard.writeText(JSON.stringify(block.questions, null, 2));
    success('Đã sao chép cấu trúc JSON của khối', `${block.title} (${block.questionCount} câu)`);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-primary-50 rounded-xl text-primary-600 border border-primary-100">
              <Library className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Thư viện Biểu mẫu & Khối Câu hỏi Chuẩn (Form & Question Library)
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
                Kho tài nguyên biểu mẫu chuẩn hóa KoboToolbox / WHO / UNICEF. Khởi tạo dự án khảo sát ngay lập tức hoặc tái sử dụng khối câu hỏi trong Form Builder.
              </p>
            </div>
          </div>
        </div>

        {/* Tab Switcher & Quick Actions */}
        <div className="flex items-center gap-2 self-start sm:self-center">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setActiveTab('templates')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'templates' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mẫu Biểu mẫu ({templates.length})
            </button>
            <button
              onClick={() => setActiveTab('blocks')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'blocks' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Khối Câu hỏi ({blocks.length})
            </button>
            <button
              onClick={() => setActiveTab('collections')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'collections' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bộ sưu tập ({collections.length})
            </button>
          </div>

          {activeTab === 'blocks' && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => setIsCreateBlockModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs"
            >
              Tạo Khối Mới
            </Button>
          )}

          {activeTab === 'collections' && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => setIsCreateColModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs"
            >
              Tạo Bộ Sưu Tập
            </Button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder={
              activeTab === 'templates' 
                ? 'Tìm mẫu theo từ khóa (WASH, Nông nghiệp, Sức khỏe, Bão lũ...)...' 
                : activeTab === 'blocks'
                ? 'Tìm khối câu hỏi (GPS, Chủ hộ, Consent, Sinh khối...)...'
                : 'Tìm kiếm bộ sưu tập...'
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white text-xs"
          />
        </div>

        {activeTab === 'templates' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-slate-400 text-[11px] font-semibold whitespace-nowrap">Lĩnh vực:</span>
            {['all', 'wash', 'agriculture', 'health', 'emergency'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? 'bg-primary-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat === 'all' ? 'Tất cả' : cat === 'wash' ? 'WASH' : cat === 'agriculture' ? 'Nông nghiệp' : cat === 'health' ? 'Y tế' : 'Cứu trợ'}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'blocks' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-slate-400 text-[11px] font-semibold whitespace-nowrap">Bộ sưu tập:</span>
            <button
              onClick={() => setSelectedCollectionId('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                selectedCollectionId === 'all'
                  ? 'bg-primary-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Tất cả
            </button>
            {collections.map(col => (
              <button
                key={col.id}
                onClick={() => setSelectedCollectionId(col.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                  selectedCollectionId === col.id
                    ? 'bg-primary-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {col.name.split('(')[0].trim()}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Tab Content */}
      {isLoading ? (
        <div className="py-16 text-center text-xs text-slate-400">Đang tải dữ liệu thư viện...</div>
      ) : activeTab === 'templates' ? (
        /* TEMPLATES TAB */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTemplates.map((tmpl) => {
            const Icon = getTemplateIcon(tmpl.category);
            return (
              <Card key={tmpl.id} className="flex flex-col justify-between hover:border-primary-300 hover:shadow-md transition">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="p-2.5 rounded-xl bg-primary-50 text-primary-600 border border-primary-100">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="primary">{tmpl.sectorLabel}</Badge>
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                        {tmpl.version}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 leading-snug line-clamp-2">
                    {tmpl.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                    {tmpl.description}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{tmpl.questionCount} câu hỏi chuẩn</span>
                    <span>{tmpl.downloads} lượt dùng</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedTemplate(tmpl)}
                      className="flex-1 text-xs"
                      leftIcon={<Eye className="w-3.5 h-3.5" />}
                    >
                      Xem trước
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleOpenUseTemplate(tmpl)}
                      className="flex-1 text-xs"
                      leftIcon={<FolderPlus className="w-3.5 h-3.5" />}
                    >
                      Sử dụng mẫu
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : activeTab === 'blocks' ? (
        /* QUESTION BLOCKS TAB */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBlocks.map((block) => (
            <Card key={block.id} className="flex flex-col justify-between hover:border-slate-300 transition">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-slate-100 rounded-lg text-slate-700">
                      <Layers className="w-4 h-4" />
                    </span>
                    <Badge variant="neutral">{block.category}</Badge>
                    {block.isCustom && <Badge variant="warning">Tùy chỉnh</Badge>}
                  </div>

                  {block.isCustom && (
                    <button
                      onClick={() => handleDeleteBlock(block.id, block.title)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded transition"
                      title="Xóa khối tùy chỉnh"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <h3 className="font-bold text-sm text-slate-900">{block.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{block.description}</p>

                {/* Tags */}
                <div className="flex flex-wrap gap-1">
                  {block.tags.map((tag, i) => (
                    <span key={i} className="text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* Questions Preview in Card */}
                <div className="space-y-1.5 pt-2">
                  {block.questions.slice(0, 3).map((q, idx) => (
                    <div key={idx} className="bg-slate-50 p-2 rounded text-[11px] text-slate-700 flex items-center justify-between">
                      <span className="truncate max-w-[180px]">{q.label.vi || q.label.en || q.name}</span>
                      <span className="font-mono text-[10px] text-slate-400 bg-white px-1.5 py-0.5 rounded border">
                        {q.type}
                      </span>
                    </div>
                  ))}
                  {block.questions.length > 3 && (
                    <div className="text-[10px] text-slate-400 text-center">
                      + thêm {block.questions.length - 3} câu hỏi khác...
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500">{block.questionCount} câu</span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewBlock(block)}
                    className="text-xs px-2.5"
                    leftIcon={<Eye className="w-3.5 h-3.5" />}
                  >
                    Xem chi tiết
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopyBlockQuestions(block)}
                    className="text-xs px-2"
                    title="Sao chép cấu trúc JSON"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        /* COLLECTIONS TAB */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {collections.map((col) => (
            <Card key={col.id} className="flex flex-col justify-between hover:border-slate-300 transition">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span 
                      className="w-3.5 h-3.5 rounded-full ring-2 ring-white shadow-xs" 
                      style={{ backgroundColor: col.color }} 
                    />
                    <Folder className="w-4 h-4 text-slate-600" />
                  </div>
                  <button
                    onClick={() => handleDeleteCollection(col.id, col.name)}
                    className="text-slate-400 hover:text-rose-600 p-1 rounded transition"
                    title="Xóa bộ sưu tập"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <h3 className="font-bold text-sm text-slate-900">{col.name}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{col.description}</p>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">{col.blockCount} khối câu hỏi</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedCollectionId(col.id);
                    setActiveTab('blocks');
                  }}
                  className="text-xs"
                >
                  Xem các khối
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* MODAL 1: PREVIEW TEMPLATE */}
      <Modal
        isOpen={!!selectedTemplate && !isUseModalOpen}
        onClose={() => setSelectedTemplate(null)}
        title={selectedTemplate?.title || 'Xem trước mẫu biểu mẫu'}
        description={`Phiên bản ${selectedTemplate?.version} • Gồm ${selectedTemplate?.questionCount} câu hỏi chuẩn hóa`}
        maxWidth="xl"
      >
        {selectedTemplate && (
          <div className="space-y-4 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-600">
              {selectedTemplate.description}
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              <span className="font-semibold text-slate-700 block">Cấu trúc các câu hỏi chi tiết:</span>
              {selectedTemplate.questions.map((q, idx) => (
                <div key={idx} className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2 shadow-2xs">
                  <div className="space-y-1">
                    <span className="font-bold text-slate-900 block">{q.label.vi || q.label.en}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-slate-400">${`{${q.name}}`}</span>
                      {q.required && <Badge variant="danger" size="sm">Bắt buộc</Badge>}
                      {q.constraint && <Badge variant="warning" size="sm">Val: {q.constraint}</Badge>}
                      {q.relevant && <Badge variant="info" size="sm">Skip: {q.relevant}</Badge>}
                      {q.calculation && <Badge variant="success" size="sm">Calc: {q.calculation}</Badge>}
                    </div>
                  </div>
                  <Badge variant="neutral">{q.type}</Badge>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button variant="outline" onClick={() => setSelectedTemplate(null)}>
                Đóng
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setNewProjectTitle(`${selectedTemplate.title} (Áp dụng)`);
                  setIsUseModalOpen(true);
                }}
                leftIcon={<FolderPlus className="w-4 h-4" />}
              >
                Sử dụng mẫu này ngay
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL 2: PREVIEW QUESTION BLOCK */}
      <Modal
        isOpen={!!previewBlock}
        onClose={() => setPreviewBlock(null)}
        title={previewBlock?.title || 'Chi tiết khối câu hỏi'}
        description={`Lĩnh vực: ${previewBlock?.category} • Gồm ${previewBlock?.questionCount} câu hỏi`}
        maxWidth="lg"
      >
        {previewBlock && (
          <div className="space-y-4 text-xs">
            <p className="text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
              {previewBlock.description}
            </p>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              <span className="font-semibold text-slate-700 block">Các câu hỏi trong khối:</span>
              {previewBlock.questions.map((q, idx) => (
                <div key={idx} className="bg-white p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-2 shadow-2xs">
                  <div>
                    <span className="font-bold text-slate-900 block">{q.label.vi || q.label.en}</span>
                    <span className="font-mono text-[10px] text-slate-400">${`{${q.name}}`}</span>
                  </div>
                  <Badge variant="neutral">{q.type}</Badge>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button variant="outline" onClick={() => setPreviewBlock(null)}>
                Đóng
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  handleCopyBlockQuestions(previewBlock);
                  setPreviewBlock(null);
                }}
                leftIcon={<Copy className="w-4 h-4" />}
              >
                Sao chép khối
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL 3: USE TEMPLATE TO CREATE PROJECT */}
      <Modal
        isOpen={isUseModalOpen}
        onClose={() => setIsUseModalOpen(false)}
        title="Khởi tạo Dự án từ Mẫu Biểu mẫu"
        description="Toàn bộ cấu trúc câu hỏi, danh mục lựa chọn và logic sẽ được sao chép vào dự án mới"
      >
        <form onSubmit={handleCreateFromTemplate} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tên dự án mới *</label>
            <input
              type="text"
              required
              value={newProjectTitle}
              onChange={(e) => setNewProjectTitle(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="bg-primary-50 p-3.5 rounded-xl border border-primary-200 text-primary-900 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-primary-600" /> Mẫu được áp dụng:
            </div>
            <p className="font-semibold">{selectedTemplate?.title}</p>
            <span className="text-[11px] text-primary-700 block">
              Dự án sẽ được gán vào tổ chức: <strong>{currentOrg?.name || 'Munashi Research Group'}</strong>
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsUseModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" isLoading={isCreatingProject} leftIcon={<FolderPlus className="w-4 h-4" />}>
              Khởi tạo và Mở Dự án
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 4: CREATE COLLECTION */}
      <Modal
        isOpen={isCreateColModalOpen}
        onClose={() => setIsCreateColModalOpen(false)}
        title="Tạo Bộ sưu tập Khối Câu hỏi Mới"
        description="Tổ chức các khối câu hỏi dùng chung theo chủ đề hoặc quy chuẩn ngành"
      >
        <form onSubmit={handleCreateCollection} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tên bộ sưu tập *</label>
            <input
              type="text"
              required
              placeholder="Ví dụ: Chỉ tiêu Y tế Dự phòng Quốc gia"
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Mô tả mục đích</label>
            <textarea
              rows={2}
              placeholder="Mô tả phạm vi áp dụng..."
              value={newColDesc}
              onChange={(e) => setNewColDesc(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Màu sắc nhận diện</label>
            <div className="flex items-center gap-3">
              {['#0284c7', '#16a34a', '#d97706', '#9333ea', '#e11d48'].map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setNewColColor(color)}
                  className={`w-7 h-7 rounded-full border-2 transition ${
                    newColColor === color ? 'border-slate-900 scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsCreateColModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              Tạo bộ sưu tập
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 5: CREATE CUSTOM QUESTION BLOCK */}
      <Modal
        isOpen={isCreateBlockModalOpen}
        onClose={() => setIsCreateBlockModalOpen(false)}
        title="Tạo Khối Câu hỏi Tùy chỉnh"
        description="Lưu khối câu hỏi vào thư viện để tái sử dụng nhanh chóng trong Form Builder"
      >
        <form onSubmit={handleCreateCustomBlock} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tiêu đề khối câu hỏi *</label>
            <input
              type="text"
              required
              placeholder="Ví dụ: Khối Mã Theo Dõi & Nhận Dạng QR"
              value={newBlockTitle}
              onChange={(e) => setNewBlockTitle(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Lĩnh vực / Phân loại</label>
              <input
                type="text"
                placeholder="Vị trí, Định danh, Kỹ thuật..."
                value={newBlockCategory}
                onChange={(e) => setNewBlockCategory(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Thẻ từ khóa (cách nhau dấu phẩy)</label>
              <input
                type="text"
                placeholder="QR, Định danh, Mã số..."
                value={newBlockTags}
                onChange={(e) => setNewBlockTags(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Mô tả khối</label>
            <textarea
              rows={2}
              placeholder="Mô tả ý nghĩa của các trường câu hỏi này..."
              value={newBlockDesc}
              onChange={(e) => setNewBlockDesc(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsCreateBlockModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              Lưu vào Thư viện
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
