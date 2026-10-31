import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Library, Search, Sparkles, Filter, Copy, ArrowRight, 
  Check, Eye, Download, BookOpen, Layers, CheckCircle2,
  FolderPlus, Droplets, HeartPulse, Sprout, ShieldAlert, Users
} from 'lucide-react';
import { Button, Badge, Card, Modal } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { projectService, formService } from '../services';
import { useOrg } from '../context/OrgContext';

interface TemplateItem {
  id: string;
  title: string;
  category: 'wash' | 'agriculture' | 'health' | 'emergency' | 'demographics';
  sectorLabel: string;
  icon: React.ElementType;
  description: string;
  questionCount: number;
  languages: string[];
  version: string;
  downloads: number;
  questions: { name: string; label: string; type: string }[];
}

interface QuestionBlock {
  id: string;
  title: string;
  category: string;
  description: string;
  questionCount: number;
  questions: { name: string; label: string; type: string }[];
}

export const FormLibraryPage: React.FC = () => {
  const navigate = useNavigate();
  const { success, error } = useToast();
  const { currentOrg } = useOrg();

  const [activeTab, setActiveTab] = useState<'templates' | 'blocks'>('templates');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateItem | null>(null);
  const [previewBlock, setPreviewBlock] = useState<QuestionBlock | null>(null);
  const [isUseModalOpen, setIsUseModalOpen] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const templates: TemplateItem[] = [
    {
      id: 'tmpl-wash-1',
      title: 'Đánh giá Tiếp cận Nước sạch & Vệ sinh Môi trường (WASH Survey)',
      category: 'wash',
      sectorLabel: 'Nước sạch & Vệ sinh (WASH)',
      icon: Droplets,
      description: 'Mẫu chuẩn đánh giá nguồn nước sinh hoạt, chất lượng giếng đào/khoan, công trình nhà tiêu và thói quen rửa tay bằng xà phòng theo khuyến nghị WHO/UNICEF.',
      questionCount: 16,
      languages: ['Tiếng Việt', 'English'],
      version: 'v2.1',
      downloads: 480,
      questions: [
        { name: 'water_source_primary', label: '1. Nguồn nước uống chính của gia đình trong mùa khô', type: 'select_one' },
        { name: 'water_collection_time', label: '2. Thời gian đi lấy nước cả đi lẫn về (phút)', type: 'integer' },
        { name: 'water_treatment', label: '3. Phương pháp xử lý nước trước khi uống', type: 'select_multiple' },
        { name: 'latrine_type', label: '4. Loại công trình vệ sinh hộ gia đình đang sử dụng', type: 'select_one' },
        { name: 'handwash_facility', label: '5. Điểm rửa tay có sẵn nước và xà phòng sát khuẩn', type: 'select_one' },
        { name: 'gps_water_point', label: '6. Tọa độ GPS nguồn nước tập trung', type: 'geopoint' },
      ],
    },
    {
      id: 'tmpl-agri-1',
      title: 'Khảo sát Nông hộ, Đất đai & An ninh Lương thực',
      category: 'agriculture',
      sectorLabel: 'Nông nghiệp & Nông thôn',
      icon: Sprout,
      description: 'Điều tra cơ cấu diện tích canh tác, sản lượng cây trồng chủ lực (lúa, cà phê, hồ tiêu, sắn), kỹ thuật tưới và mức độ tiếp cận phân bón, thuốc BVTV.',
      questionCount: 22,
      languages: ['Tiếng Việt', 'English'],
      version: 'v1.4',
      downloads: 620,
      questions: [
        { name: 'total_land_area', label: '1. Tổng diện tích đất nông nghiệp đang canh tác (m²)', type: 'decimal' },
        { name: 'primary_crop', label: '2. Cây trồng mang lại nguồn thu nhập chính', type: 'select_one' },
        { name: 'annual_yield', label: '3. Sản lượng thu hoạch ước tính niên vụ vừa qua (tấn)', type: 'decimal' },
        { name: 'irrigation_source', label: '4. Nguồn nước cấp cho hệ thống tưới tiêu', type: 'select_one' },
        { name: 'fertilizer_usage', label: '5. Các loại phân bón hóa học và hữu cơ áp dụng', type: 'select_multiple' },
      ],
    },
    {
      id: 'tmpl-health-1',
      title: 'Tầm soát Dinh dưỡng & Sức khỏe Trẻ em Dưới 5 Tuổi',
      category: 'health',
      sectorLabel: 'Y tế & Dinh dưỡng',
      icon: HeartPulse,
      description: 'Bộ công cụ nhân trắc học đo chiều cao, cân nặng, vòng cánh tay (MUAC), tiền sử tiêm chủng mở rộng và các đợt ốm trong 2 tuần qua.',
      questionCount: 18,
      languages: ['Tiếng Việt', 'English'],
      version: 'v3.0',
      downloads: 310,
      questions: [
        { name: 'child_dob', label: '1. Ngày tháng năm sinh của trẻ', type: 'date' },
        { name: 'child_gender', label: '2. Giới tính của trẻ', type: 'select_one' },
        { name: 'weight_kg', label: '3. Cân nặng của trẻ (kg)', type: 'decimal' },
        { name: 'height_cm', label: '4. Chiều cao / Chiều dài nằm (cm)', type: 'decimal' },
        { name: 'muac_score', label: '5. Vòng cánh tay MUAC (mm)', type: 'integer' },
        { name: 'vaccination_card', label: '6. Ảnh chụp sổ tiêm chủng của trẻ', type: 'image' },
      ],
    },
    {
      id: 'tmpl-emer-1',
      title: 'Đánh giá Nhanh Thiệt hại Bão lũ & Nhu cầu Cứu trợ Khẩn cấp',
      category: 'emergency',
      sectorLabel: 'Cứu trợ Khẩn cấp',
      icon: ShieldAlert,
      description: 'Mẫu đánh giá cấp bách đa ngành sau thiên tai: mức độ hư hỏng nhà ở, mất mát lương thực, nước sạch, thuốc men và hỗ trợ tài chính cần ưu tiên.',
      questionCount: 15,
      languages: ['Tiếng Việt', 'English'],
      version: 'v1.1',
      downloads: 540,
      questions: [
        { name: 'house_damage_level', label: '1. Mức độ hư hỏng của công trình nhà ở', type: 'select_one' },
        { name: 'displaced_members', label: '2. Số nhân khẩu phải sơ tán khỏi nơi cư trú', type: 'integer' },
        { name: 'food_stocks_days', label: '3. Lương thực dự trữ còn đủ sử dụng trong bao nhiêu ngày', type: 'integer' },
        { name: 'urgent_needs', label: '4. Nhu cầu cứu trợ khẩn cấp cần ưu tiên hàng đầu', type: 'select_multiple' },
        { name: 'damage_photo', label: '5. Hình ảnh chụp hiện trường thiệt hại', type: 'image' },
      ],
    },
    {
      id: 'tmpl-demo-1',
      title: 'Bảng kê Nhân khẩu & Điều tra Hộ gia đình Toàn diện',
      category: 'demographics',
      sectorLabel: 'Nhân khẩu & Xã hội',
      icon: Users,
      description: 'Thu thập thông tin từng thành viên trong gia đình: mối quan hệ với chủ hộ, trình độ học vấn, tình trạng việc làm, bảo hiểm y tế và thu nhập bình quân.',
      questionCount: 20,
      languages: ['Tiếng Việt', 'English'],
      version: 'v2.0',
      downloads: 890,
      questions: [
        { name: 'household_size', label: '1. Tổng số người thường trú trong hộ', type: 'integer' },
        { name: 'ethnicity', label: '2. Thành phần dân tộc của chủ hộ', type: 'select_one' },
        { name: 'education_level', label: '3. Trình độ học vấn cao nhất đạt được', type: 'select_one' },
        { name: 'income_monthly', label: '4. Thu nhập bình quân hàng tháng của hộ (triệu VNĐ)', type: 'decimal' },
      ],
    },
  ];

  const questionBlocks: QuestionBlock[] = [
    {
      id: 'block-gps',
      title: 'Khối Tọa độ GPS & Định vị Thực địa',
      category: 'Vị trí GIS',
      description: 'Thu thập tọa độ vĩ độ/kinh độ, độ cao và bán kính chính xác kèm bản đồ vệ tinh.',
      questionCount: 3,
      questions: [
        { name: 'site_gps', label: 'Tọa độ GPS điểm khảo sát', type: 'geopoint' },
        { name: 'gps_accuracy', label: 'Độ chính xác đo đạc (m)', type: 'decimal' },
        { name: 'location_notes', label: 'Mô tả mốc địa lý dễ nhận diện', type: 'text' },
      ],
    },
    {
      id: 'block-head',
      title: 'Khối Thông tin Chủ hộ & Nhân khẩu',
      category: 'Nhân khẩu',
      description: 'Ghi nhận họ tên, CCCD/CMND, giới tính, năm sinh và số điện thoại liên lạc.',
      questionCount: 5,
      questions: [
        { name: 'head_name', label: 'Họ và tên chủ hộ', type: 'text' },
        { name: 'head_gender', label: 'Giới tính', type: 'select_one' },
        { name: 'head_age', label: 'Tuổi của chủ hộ', type: 'integer' },
        { name: 'head_id_card', label: 'Số Căn cước công dân (12 số)', type: 'text' },
        { name: 'phone_number', label: 'Số điện thoại liên lạc', type: 'text' },
      ],
    },
    {
      id: 'block-consent',
      title: 'Khối Xác nhận Đồng ý Tham gia & Chữ ký',
      category: 'Pháp lý & Đạo đức',
      description: 'Đoạn văn bản đồng ý tham gia nghiên cứu và chữ ký cam kết xác nhận của người phỏng vấn.',
      questionCount: 3,
      questions: [
        { name: 'consent_statement', label: 'Đoạn văn bản giải thích quyền lợi và bảo mật thông tin', type: 'note' },
        { name: 'consent_agreed', label: 'Người trả lời đồng ý tham gia phỏng vấn', type: 'acknowledge' },
        { name: 'signature_photo', label: 'Chụp chữ ký người được phỏng vấn', type: 'image' },
      ],
    },
  ];

  const filteredTemplates = templates.filter(t => {
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase()) || 
                        t.description.toLowerCase().includes(search.toLowerCase());
    const matchCategory = selectedCategory === 'all' || t.category === selectedCategory;
    return matchSearch && matchCategory;
  });

  const handleOpenUseTemplate = (tmpl: TemplateItem) => {
    setSelectedTemplate(tmpl);
    setNewProjectTitle(`${tmpl.title} (Áp dụng)`);
    setIsUseModalOpen(true);
  };

  const handleCreateFromTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate || !newProjectTitle.trim()) return;

    setIsCreating(true);
    try {
      const newProj = await projectService.createProject(
        newProjectTitle,
        selectedTemplate.description,
        selectedTemplate.category,
        currentOrg?.id || 'org-1'
      );

      // Save questions from template
      const templateQuestions = selectedTemplate.questions.map((q, idx) => ({
        id: `q-tmpl-${Date.now()}-${idx}`,
        name: q.name,
        type: q.type as any,
        label: { vi: q.label, en: q.label },
        required: true,
        order: idx + 1,
      }));

      await formService.saveSchema(newProj.id, {
        id: `form-${newProj.id}`,
        projectId: newProj.id,
        title: selectedTemplate.title,
        version: 'v1.0.0',
        defaultLanguage: 'vi',
        languages: ['vi', 'en'],
        choiceLists: {
          yes_no: [
            { id: 'c-1', name: 'yes', label: { vi: 'Có', en: 'Yes' } },
            { id: 'c-2', name: 'no', label: { vi: 'Không', en: 'No' } }
          ]
        },
        questions: templateQuestions,
        updatedAt: new Date().toISOString(),
      });

      setIsCreating(false);
      setIsUseModalOpen(false);
      success('Khởi tạo dự án từ mẫu thành công!', newProj.title);
      navigate(`/projects/${newProj.id}`);
    } catch {
      setIsCreating(false);
      error('Lỗi khi áp dụng mẫu');
    }
  };

  const handleCopyBlock = (block: QuestionBlock) => {
    success('Đã sao chép khối câu hỏi vào bộ nhớ tạm', `${block.title} (${block.questionCount} câu)`);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary-50 rounded-xl text-primary-600">
              <Library className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Thư viện Biểu mẫu & Khối Câu hỏi Mẫu (Form & Question Library)
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Kho tài nguyên biểu mẫu tiêu chuẩn chuẩn hóa theo khuyến nghị quốc tế (WASH, Y tế, Nông nghiệp, Cứu trợ bão lũ). 
            Khởi tạo dự án mới nhanh chóng chỉ với 1 cú click hoặc tái sử dụng các khối câu hỏi trong Form Builder.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-center text-xs">
          <button
            onClick={() => setActiveTab('templates')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'templates' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mẫu Biểu mẫu ({templates.length})
          </button>
          <button
            onClick={() => setActiveTab('blocks')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'blocks' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Khối Câu hỏi ({questionBlocks.length})
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm mẫu biểu mẫu theo từ khóa (WASH, Dinh dưỡng, Nông nghiệp, Bão lũ...)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white text-xs"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-slate-400 text-[11px] font-semibold whitespace-nowrap">Lĩnh vực:</span>
          {['all', 'wash', 'agriculture', 'health', 'emergency', 'demographics'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                selectedCategory === cat
                  ? 'bg-primary-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat === 'all' ? 'Tất cả' : cat === 'wash' ? 'WASH' : cat === 'agriculture' ? 'Nông nghiệp' : cat === 'health' ? 'Y tế' : cat === 'emergency' ? 'Cứu trợ' : 'Nhân khẩu'}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'templates' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTemplates.map((tmpl) => {
            const Icon = tmpl.icon;
            return (
              <Card key={tmpl.id} className="flex flex-col justify-between hover:border-primary-300 hover:shadow-md transition">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="p-2.5 rounded-xl bg-primary-50 text-primary-600">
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
      ) : (
        /* Question Blocks Area */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {questionBlocks.map((block) => (
            <Card key={block.id} className="flex flex-col justify-between hover:border-slate-300 transition">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="p-2 bg-slate-100 rounded-lg text-slate-700">
                    <Layers className="w-4 h-4" />
                  </span>
                  <Badge variant="neutral">{block.category}</Badge>
                </div>
                <h3 className="font-bold text-sm text-slate-900">{block.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{block.description}</p>
                <div className="space-y-1.5 pt-2">
                  {block.questions.map((q, idx) => (
                    <div key={idx} className="bg-slate-50 p-2 rounded text-[11px] text-slate-700 flex items-center justify-between">
                      <span className="truncate max-w-[200px]">{q.label}</span>
                      <span className="font-mono text-[10px] text-slate-400 bg-white px-1.5 py-0.2 rounded border">
                        {q.type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">{block.questionCount} trường dữ liệu</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopyBlock(block)}
                  leftIcon={<Copy className="w-3.5 h-3.5" />}
                  className="text-xs"
                >
                  Sao chép khối
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Xem Trước Mẫu (Preview Template Modal) */}
      <Modal
        isOpen={!!selectedTemplate && !isUseModalOpen}
        onClose={() => setSelectedTemplate(null)}
        title={selectedTemplate?.title || 'Xem trước mẫu biểu mẫu'}
        description={`Phiên bản ${selectedTemplate?.version} • Gồm ${selectedTemplate?.questionCount} câu hỏi chuẩn hóa`}
      >
        {selectedTemplate && (
          <div className="space-y-4">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-600">
              {selectedTemplate.description}
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              <span className="text-xs font-semibold text-slate-700 block">Danh sách các câu hỏi tiêu biểu:</span>
              {selectedTemplate.questions.map((q, idx) => (
                <div key={idx} className="bg-white p-3 rounded-lg border border-slate-200 text-xs flex items-center justify-between gap-2 shadow-2xs">
                  <div>
                    <span className="font-bold text-slate-900 block">{q.label}</span>
                    <span className="font-mono text-[10px] text-slate-400">${`{${q.name}}`}</span>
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

      {/* Modal Khởi Tạo Dự Án Từ Mẫu (Use Template Modal) */}
      <Modal
        isOpen={isUseModalOpen}
        onClose={() => setIsUseModalOpen(false)}
        title="Khởi tạo Dự án từ Mẫu Biểu mẫu"
        description="Toàn bộ cấu trúc câu hỏi, danh sách lựa chọn và logic sẽ được sao chép vào dự án mới"
      >
        <form onSubmit={handleCreateFromTemplate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Tên dự án mới *</label>
            <input
              type="text"
              required
              value={newProjectTitle}
              onChange={(e) => setNewProjectTitle(e.target.value)}
              className="mt-1 w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="bg-primary-50 p-3 rounded-xl border border-primary-200 text-xs text-primary-800 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-primary-600" /> Mẫu được áp dụng:
            </div>
            <p>{selectedTemplate?.title}</p>
            <span className="text-[11px] text-primary-600 font-medium block">
              Dự án sẽ được gán vào tổ chức: <strong>{currentOrg?.name || 'Tổ chức mặc định'}</strong>
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsUseModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" isLoading={isCreating}>
              Khởi tạo và mở Form Builder
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
