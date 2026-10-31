import { 
  User, Organization, Project, FormSchema, Submission, 
  WebhookConfig, WebhookDelivery, AiProcessingJob, AuditLog, SystemMetrics, ApiToken,
  LibraryQuestionBlock, LibraryTemplate, LibraryCollection, DynamicDataAttachment, StaticMediaAttachment,
  ProjectCollaborator, OwnershipTransferRecord
} from '../../types';

// ==============================================================================
// MOCK DATA STORE WITH LOCAL STORAGE PERSISTENCE
// ==============================================================================

const STORAGE_PREFIX = 'munashi_toolbox_';

function getStoredOr<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(STORAGE_PREFIX + key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

export function saveStored<T>(key: string, value: T): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.error('LocalStorage write error:', e);
  }
}

// ------------------------------------------------------------------------------
// INITIAL DATASETS
// ------------------------------------------------------------------------------

export const initialUsers: User[] = [
  {
    id: 'u-1',
    email: 'admin@munashi.org',
    username: 'admin',
    fullName: 'Lê Đức Thắng (Admin)',
    role: 'superadmin',
    isActive: true,
    isVerified: true,
    mfaEnabled: true,
    createdAt: '2026-01-15T08:00:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: 'u-2',
    email: 'surveyor.gialai@munashi.org',
    username: 'surveyor_gialai',
    fullName: 'Nguyễn Văn An (Điều tra viên)',
    role: 'collector',
    isActive: true,
    isVerified: true,
    mfaEnabled: false,
    createdAt: '2026-03-10T09:30:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: 'u-3',
    email: 'analyst@munashi.org',
    username: 'analyst_mai',
    fullName: 'Trần Thị Mai (Chuyên viên Thống kê)',
    role: 'analyst',
    isActive: true,
    isVerified: true,
    mfaEnabled: false,
    createdAt: '2026-04-01T14:20:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
  }
];

export const initialOrganizations: Organization[] = [
  {
    id: 'org-1',
    name: 'Viện Nghiên cứu Phát triển Cộng đồng',
    slug: 'vien-phat-trien-cong-dong',
    description: 'Tổ chức nghiên cứu khảo sát kinh tế - xã hội và bảo tồn đa dạng sinh học.',
    ownerId: 'u-1',
    memberCount: 8,
    projectCount: 4,
    createdAt: '2026-01-15T08:30:00Z',
  },
  {
    id: 'org-2',
    name: 'Dự án Hỗ trợ Sinh kế Rừng Tây Nguyên (REDD+)',
    slug: 'redd-plus-tay-nguyen',
    description: 'Chương trình hợp tác bảo vệ rừng và nâng cao đời sống đồng bào thiểu số.',
    ownerId: 'u-1',
    memberCount: 15,
    projectCount: 2,
    createdAt: '2026-02-20T10:00:00Z',
  }
];

export const initialProjects: Project[] = [
  {
    id: 'proj-1',
    title: 'Khảo sát Nông nghiệp & Dân sinh Gia Lai 2026',
    slug: 'khao-sat-nong-nghiep-gia-lai-2026',
    description: 'Thu thập thông tin nhân khẩu, diện tích canh tác lúa/ngô, nguồn nước và tọa độ GPS tại các buôn làng.',
    organizationId: 'org-1',
    createdById: 'u-1',
    status: 'deployed',
    sector: 'agriculture',
    country: 'Việt Nam',
    submissionCount: 48,
    formVersion: 'v1.2.0',
    lastSubmissionAt: '2026-10-31T14:25:00Z',
    isPublic: true,
    createdAt: '2026-06-10T08:00:00Z',
    updatedAt: '2026-10-31T14:25:00Z',
  },
  {
    id: 'proj-2',
    title: 'Khảo sát Cơ sở Kinh doanh & Doanh nghiệp Vừa và Nhỏ',
    slug: 'khao-sat-co-so-kinh-doanh-2026',
    description: 'Điều tra thông tin đăng ký kinh doanh, lao động, doanh thu và tuân thủ giấy phép cơ sở.',
    organizationId: 'org-1',
    createdById: 'u-1',
    status: 'deployed',
    sector: 'other',
    country: 'Việt Nam',
    submissionCount: 14,
    formVersion: 'v1.0.0',
    isPublic: true,
    createdAt: '2026-09-01T09:00:00Z',
    updatedAt: '2026-09-15T11:00:00Z',
  },
  {
    id: 'proj-3',
    title: 'Điều tra Quản lý Rừng & Sử dụng Đất Lâm nghiệp',
    slug: 'dieu-tra-quan-ly-rung-tay-nguyen',
    description: 'Khảo sát hiện trạng tán rừng, sinh khối, ô tiêu chuẩn lặp và phát hiện vi phạm xâm hại.',
    organizationId: 'org-2',
    createdById: 'u-1',
    status: 'deployed',
    sector: 'forestry',
    country: 'Việt Nam',
    submissionCount: 32,
    formVersion: 'v1.5.0',
    lastSubmissionAt: '2026-10-30T16:40:00Z',
    isPublic: true,
    createdAt: '2026-04-12T07:30:00Z',
    updatedAt: '2026-10-30T16:40:00Z',
  },
  {
    id: 'proj-4',
    title: 'Giám sát Tuần tra & Đa dạng Sinh học Vườn Quốc gia',
    slug: 'tuan-tra-vuon-quoc-gia-2025',
    description: 'Lưu trữ lộ trình tuần tra, ghi nhận các dấu hiệu vi phạm lâm luật năm 2025.',
    organizationId: 'org-2',
    createdById: 'u-1',
    status: 'archived',
    sector: 'forestry',
    country: 'Việt Nam',
    submissionCount: 340,
    formVersion: 'v1.0.0',
    lastSubmissionAt: '2025-12-31T23:59:00Z',
    isPublic: false,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-12-31T23:59:00Z',
  }
];

export const initialFormSchema: FormSchema = {
  id: 'form-proj-1',
  projectId: 'proj-1',
  title: 'Phiếu Khảo sát Hộ Dân & Hoạt động Canh tác',
  version: 'v1.2.0',
  defaultLanguage: 'vi',
  languages: ['vi', 'en'],
  deployedAt: '2026-06-15T10:00:00Z',
  updatedAt: '2026-10-31T14:00:00Z',
  choiceLists: {
    yes_no: [
      { id: 'c-1', name: 'yes', label: { vi: 'Có', en: 'Yes' } },
      { id: 'c-2', name: 'no', label: { vi: 'Không', en: 'No' } }
    ],
    gender_list: [
      { id: 'c-3', name: 'male', label: { vi: 'Nam', en: 'Male' } },
      { id: 'c-4', name: 'female', label: { vi: 'Nữ', en: 'Female' } },
      { id: 'c-5', name: 'other', label: { vi: 'Khác', en: 'Other' } }
    ],
    crop_list: [
      { id: 'c-6', name: 'rice', label: { vi: 'Lúa nước', en: 'Paddy Rice' } },
      { id: 'c-7', name: 'corn', label: { vi: 'Bắp / Ngô', en: 'Corn' } },
      { id: 'c-8', name: 'coffee', label: { vi: 'Cà phê Robusta', en: 'Robusta Coffee' } },
      { id: 'c-9', name: 'pepper', label: { vi: 'Hồ tiêu', en: 'Black Pepper' } },
      { id: 'c-10', name: 'cassava', label: { vi: 'Sắn / Mì', en: 'Cassava' } }
    ],
    water_source: [
      { id: 'c-11', name: 'tap', label: { vi: 'Nước máy công cộng', en: 'Piped Water' } },
      { id: 'c-12', name: 'well', label: { vi: 'Giếng đào / Giếng khoan', en: 'Dug/Drilled Well' } },
      { id: 'c-13', name: 'stream', label: { vi: 'Nước khe suối / Tự chảy', en: 'Natural Stream' } }
    ]
  },
  questions: [
    {
      id: 'q-1',
      name: 'surveyor_name',
      type: 'text',
      label: { vi: '1. Họ và tên điều tra viên', en: 'Surveyor Full Name' },
      required: true,
      order: 1
    },
    {
      id: 'q-2',
      name: 'survey_date',
      type: 'date',
      label: { vi: '2. Ngày thực hiện phỏng vấn', en: 'Survey Date' },
      required: true,
      order: 2
    },
    {
      id: 'q-3',
      name: 'household_head',
      type: 'text',
      label: { vi: '3. Họ và tên chủ hộ', en: 'Household Head Name' },
      hint: { vi: 'Ghi rõ họ tên theo căn cước công dân', en: 'As stated in Citizen ID card' },
      required: true,
      order: 3
    },
    {
      id: 'q-4',
      name: 'head_gender',
      type: 'select_one',
      choiceListName: 'gender_list',
      label: { vi: '4. Giới tính chủ hộ', en: 'Gender of Household Head' },
      required: true,
      order: 4
    },
    {
      id: 'q-5',
      name: 'head_age',
      type: 'integer',
      label: { vi: '5. Tuổi của chủ hộ', en: 'Age of Household Head' },
      hint: { vi: 'Phải đủ từ 18 tuổi trở lên', en: 'Must be 18 or older' },
      required: true,
      constraint: '. >= 18 and . <= 120',
      constraintMessage: { vi: 'Tuổi chủ hộ phải từ 18 đến 120', en: 'Age must be between 18 and 120' },
      order: 5
    },
    {
      id: 'q-6',
      name: 'phone_number',
      type: 'text',
      label: { vi: '6. Số điện thoại liên lạc', en: 'Phone Number' },
      required: false,
      order: 6
    },
    {
      id: 'q-7',
      name: 'gps_location',
      type: 'geopoint',
      label: { vi: '7. Tọa độ GPS vị trí nhà ở', en: 'GPS Location of House' },
      hint: { vi: 'Bật GPS của máy và lấy tọa độ chính xác dưới 10m', en: 'Ensure accuracy < 10m' },
      required: true,
      order: 7
    },
    {
      id: 'q-8',
      name: 'has_farming',
      type: 'select_one',
      choiceListName: 'yes_no',
      label: { vi: '8. Hộ gia đình có đất canh tác nông nghiệp không?', en: 'Does the household have agricultural farming land?' },
      required: true,
      order: 8
    },
    {
      id: 'q-9',
      name: 'farming_area',
      type: 'decimal',
      label: { vi: '9. Tổng diện tích đất canh tác (m²)', en: 'Total Farming Area (sq meters)' },
      relevant: "selected(${has_farming}, 'yes')",
      required: true,
      constraint: '. > 0',
      constraintMessage: { vi: 'Diện tích phải lớn hơn 0', en: 'Area must be greater than 0' },
      order: 9
    },
    {
      id: 'q-10',
      name: 'crops_cultivated',
      type: 'select_multiple',
      choiceListName: 'crop_list',
      label: { vi: '10. Các loại cây trồng chính hiện nay', en: 'Main crops cultivated' },
      relevant: "selected(${has_farming}, 'yes')",
      required: true,
      order: 10
    },
    {
      id: 'q-11',
      name: 'has_irrigation',
      type: 'select_one',
      choiceListName: 'yes_no',
      label: { vi: '11. Có hệ thống tưới chủ động không?', en: 'Is there an active irrigation system?' },
      relevant: "selected(${has_farming}, 'yes')",
      required: false,
      order: 11
    },
    {
      id: 'q-12',
      name: 'water_source_main',
      type: 'select_one',
      choiceListName: 'water_source',
      label: { vi: '12. Nguồn nước sinh hoạt chính của gia đình', en: 'Main domestic water source' },
      required: true,
      order: 12
    },
    {
      id: 'q-13',
      name: 'household_photo',
      type: 'image',
      label: { vi: '13. Chụp ảnh mặt trước nhà ở hoặc chủ hộ', en: 'Photo of house front or household head' },
      required: false,
      order: 13
    },
    {
      id: 'q-14',
      name: 'interview_audio',
      type: 'audio',
      label: { vi: '14. Ghi âm phỏng vấn chia sẻ khó khăn', en: 'Audio recording of interview' },
      required: false,
      order: 14
    },
    {
      id: 'q-15',
      name: 'household_members_count',
      type: 'integer',
      label: { vi: '15. Tổng số nhân khẩu trong gia đình', en: 'Total Household Members' },
      required: true,
      constraint: '. >= 1 and . <= 30',
      constraintMessage: { vi: 'Số nhân khẩu từ 1 đến 30 người', en: 'Must be between 1 and 30' },
      order: 15
    },
    {
      id: 'q-16',
      name: 'survey_end_time',
      type: 'time',
      label: { vi: '16. Giờ kết thúc phỏng vấn', en: 'Interview End Time' },
      required: false,
      order: 16
    },
    {
      id: 'q-17',
      name: 'notes',
      type: 'text',
      label: { vi: '17. Ghi chú thêm của điều tra viên', en: 'Additional Surveyor Notes' },
      required: false,
      order: 17
    },
    {
      id: 'q-18',
      name: 'household_barcode',
      type: 'barcode',
      label: { vi: '18. Quét mã vạch số thẻ bảo hiểm y tế / CCCD', en: 'Scan Citizen Card Barcode' },
      required: false,
      order: 18
    },
    {
      id: 'q-19',
      name: 'consent_ack',
      type: 'acknowledge',
      label: { vi: '19. Chủ hộ đã đồng ý cung cấp thông tin khảo sát', en: 'Household head agrees to survey terms' },
      required: true,
      order: 19
    },
    {
      id: 'q-20',
      name: 'completion_status',
      type: 'calculate',
      label: { vi: '20. Trạng thái hoàn thành tự động', en: 'Auto Completion Status' },
      calculation: 'if(${household_members_count} > 0, "complete", "incomplete")',
      required: false,
      order: 20
    }
  ]
};

// ==============================================================================
// FORM B: KHẢO SÁT CƠ SỞ KINH DOANH & DOANH NGHIỆP (BIZ FORM)
// ==============================================================================
export const businessFormSchema: FormSchema = {
  id: 'form-proj-2',
  projectId: 'proj-2',
  title: 'Phiếu Điều tra Cơ sở Sản xuất & Doanh nghiệp 2026',
  version: 'v1.0.0',
  defaultLanguage: 'vi',
  languages: ['vi', 'en'],
  deployedAt: '2026-09-10T08:00:00Z',
  updatedAt: '2026-10-31T15:00:00Z',
  choiceLists: {
    yes_no: [
      { id: 'c-1', name: 'yes', label: { vi: 'Có', en: 'Yes' } },
      { id: 'c-2', name: 'no', label: { vi: 'Không', en: 'No' } }
    ],
    biz_types: [
      { id: 'bt-1', name: 'retail', label: { vi: 'Thương mại & Bán lẻ', en: 'Retail Trade' } },
      { id: 'bt-2', name: 'manufacturing', label: { vi: 'Sản xuất & Chế biến', en: 'Manufacturing' } },
      { id: 'bt-3', name: 'services', label: { vi: 'Dịch vụ & Lưu trú', en: 'Services & Hospitality' } }
    ],
    biz_sectors: [
      { id: 'bs-1', name: 'grocery', filterValue: 'retail', label: { vi: 'Cửa hàng tạp hóa / Tiện lợi', en: 'Convenience Store' } },
      { id: 'bs-2', name: 'electronics', filterValue: 'retail', label: { vi: 'Thiết bị điện tử & Viễn thông', en: 'Electronics' } },
      { id: 'bs-3', name: 'woodworking', filterValue: 'manufacturing', label: { vi: 'Chế biến gỗ & Mỹ nghệ', en: 'Woodworking' } },
      { id: 'bs-4', name: 'coffee_processing', filterValue: 'manufacturing', label: { vi: 'Chế biến nông sản & Cà phê', en: 'Agri Processing' } },
      { id: 'bs-5', name: 'restaurant', filterValue: 'services', label: { vi: 'Nhà hàng & Ẩm thực', en: 'Restaurant' } },
      { id: 'bs-6', name: 'lodging', filterValue: 'services', label: { vi: 'Khách sạn & Nhà nghỉ', en: 'Hotel & Lodging' } }
    ]
  },
  questions: [
    {
      id: 'bq-1',
      name: 'biz_name',
      type: 'text',
      label: { vi: '1. Tên cơ sở sản xuất / Doanh nghiệp', en: 'Business / Enterprise Name' },
      required: true,
      order: 1
    },
    {
      id: 'bq-2',
      name: 'tax_id',
      type: 'barcode',
      label: { vi: '2. Mã số thuế / Số ĐKKD (Quét hoặc Nhập)', en: 'Tax ID / Business Registration No.' },
      required: false,
      order: 2
    },
    {
      id: 'bq-3',
      name: 'biz_type',
      type: 'select_one',
      choiceListName: 'biz_types',
      label: { vi: '3. Phân ngành kinh doanh chính', en: 'Main Business Sector' },
      required: true,
      order: 3
    },
    {
      id: 'bq-4',
      name: 'biz_sector',
      type: 'select_one',
      choiceListName: 'biz_sectors',
      choiceFilter: 'category = ${biz_type}',
      label: { vi: '4. Lĩnh vực hoạt động cụ thể (Cascading Select)', en: 'Specific Business Activity' },
      required: true,
      order: 4
    },
    {
      id: 'bq-5',
      name: 'num_employees',
      type: 'integer',
      label: { vi: '5. Tổng số lao động thường xuyên', en: 'Total Regular Employees' },
      constraint: '. >= 1',
      constraintMessage: { vi: 'Số lao động phải từ 1 người trở lên', en: 'Employees must be at least 1' },
      required: true,
      order: 5
    },
    {
      id: 'bq-6',
      name: 'monthly_revenue',
      type: 'decimal',
      label: { vi: '6. Doanh thu bình quân hàng tháng (triệu VNĐ)', en: 'Average Monthly Revenue (Million VND)' },
      constraint: '. >= 0',
      constraintMessage: { vi: 'Doanh thu không thể mang giá trị âm', en: 'Revenue must be non-negative' },
      required: true,
      order: 6
    },
    {
      id: 'bq-7',
      name: 'annual_turnover',
      type: 'calculate',
      calculation: '${monthly_revenue} * 12',
      label: { vi: '7. Doanh thu năm ước tính (triệu VNĐ)', en: 'Estimated Annual Revenue' },
      required: false,
      order: 7
    },
    {
      id: 'bq-8',
      name: 'has_license',
      type: 'select_one',
      choiceListName: 'yes_no',
      label: { vi: '8. Cơ sở có Giấy phép An toàn thực phẩm / PCCC không?', en: 'Has Safety / Fire Prevention License?' },
      required: true,
      order: 8
    },
    {
      id: 'bq-9',
      name: 'license_photo',
      type: 'image',
      relevant: "${has_license} = 'yes'",
      label: { vi: '9. Chụp ảnh Giấy phép / Chứng nhận chứng minh', en: 'Photo of Business License' },
      required: false,
      order: 9
    },
    {
      id: 'bq-10',
      name: 'biz_consent',
      type: 'acknowledge',
      label: { vi: '10. Đại diện cơ sở cam kết thông tin kê khai là chính xác', en: 'Representative confirms accuracy' },
      required: true,
      order: 10
    }
  ]
};

// ==============================================================================
// FORM C: KHẢO SÁT LÂM NGHIỆP & SỬ DỤNG ĐẤT VỚI REPEAT GROUP & MULTI-SKIP LOGIC
// ==============================================================================
export const landForestryFormSchema: FormSchema = {
  id: 'form-proj-3',
  projectId: 'proj-3',
  title: 'Khảo sát Quản lý Sử dụng Đất & Diễn biến Rừng Tây Nguyên',
  version: 'v1.5.0',
  defaultLanguage: 'vi',
  languages: ['vi', 'en'],
  deployedAt: '2026-08-01T09:00:00Z',
  updatedAt: '2026-10-31T15:30:00Z',
  choiceLists: {
    yes_no: [
      { id: 'c-1', name: 'yes', label: { vi: 'Có', en: 'Yes' } },
      { id: 'c-2', name: 'no', label: { vi: 'Không', en: 'No' } }
    ],
    provinces: [
      { id: 'p-1', name: 'gialai', label: { vi: 'Gia Lai', en: 'Gia Lai' } },
      { id: 'p-2', name: 'kontum', label: { vi: 'Kon Tum', en: 'Kon Tum' } }
    ],
    districts: [
      { id: 'd-1', name: 'chupah', filterValue: 'gialai', label: { vi: 'Huyện Chư Păh (Gia Lai)', en: 'Chu Pah' } },
      { id: 'd-2', name: 'kbang', filterValue: 'gialai', label: { vi: 'Huyện Kbang (Gia Lai)', en: 'Kbang' } },
      { id: 'd-3', name: 'dakglei', filterValue: 'kontum', label: { vi: 'Huyện Đắk Glei (Kon Tum)', en: 'Dak Glei' } }
    ],
    forest_types: [
      { id: 'ft-1', name: 'natural_rich', label: { vi: 'Rừng tự nhiên giàu', en: 'Rich Natural Forest' } },
      { id: 'ft-2', name: 'plantation', label: { vi: 'Rừng trồng kinh tế', en: 'Plantation Forest' } }
    ],
    threat_list: [
      { id: 'th-1', name: 'logging', label: { vi: 'Khai thác gỗ trái phép', en: 'Illegal Logging' } },
      { id: 'th-2', name: 'encroachment', label: { vi: 'Lấn chiếm đất làm nương rẫy', en: 'Encroachment' } },
      { id: 'th-3', name: 'fire', label: { vi: 'Cháy rừng / Đốt thực bì', en: 'Forest Fire' } }
    ]
  },
  questions: [
    {
      id: 'lq-1',
      name: 'ranger_name',
      type: 'text',
      label: { vi: '1. Họ và tên cán bộ kiểm lâm tuần tra', en: 'Forest Ranger Name' },
      required: true,
      order: 1
    },
    {
      id: 'lq-2',
      name: 'patrol_datetime',
      type: 'datetime',
      label: { vi: '2. Thời gian bắt đầu tuần tra', en: 'Patrol Date and Time' },
      required: true,
      order: 2
    },
    {
      id: 'lq-3',
      name: 'province',
      type: 'select_one',
      choiceListName: 'provinces',
      label: { vi: '3. Tỉnh / Thành phố quản lý', en: 'Province' },
      required: true,
      order: 3
    },
    {
      id: 'lq-4',
      name: 'district',
      type: 'select_one',
      choiceListName: 'districts',
      choiceFilter: 'province = ${province}',
      label: { vi: '4. Huyện / Ban Quản lý rừng (Cascading Select)', en: 'District / Forest Reserve' },
      required: true,
      order: 4
    },
    {
      id: 'lq-5',
      name: 'plot_gps',
      type: 'geopoint',
      label: { vi: '5. Tọa độ GPS ranh giới tiểu khu rừng', en: 'Forest Plot GPS Coordinates' },
      required: true,
      order: 5
    },
    {
      id: 'lq-6',
      name: 'group_ecological',
      type: 'begin_group',
      label: { vi: 'Đánh giá Hiện trạng Sinh thái Rừng', en: 'Forest Ecological Assessment' },
      hint: { vi: 'Ghi nhận độ che phủ và các nguy cơ xâm hại', en: 'Canopy cover and threat indicators' },
      required: false,
      order: 6
    },
    {
      id: 'lq-7',
      name: 'forest_type',
      type: 'select_one',
      choiceListName: 'forest_types',
      label: { vi: '7. Loại hình rừng thực địa', en: 'Forest Type' },
      required: true,
      order: 7
    },
    {
      id: 'lq-8',
      name: 'canopy_cover',
      type: 'integer',
      label: { vi: '8. Độ tàn che tán rừng (%)', en: 'Canopy Cover Percentage' },
      constraint: '. >= 0 and . <= 100',
      constraintMessage: { vi: 'Độ tàn che phải nằm trong khoảng từ 0% đến 100%', en: 'Canopy cover must be between 0% and 100%' },
      required: true,
      order: 8
    },
    {
      id: 'lq-9',
      name: 'estimated_biomass',
      type: 'calculate',
      calculation: '${canopy_cover} * 1.85',
      label: { vi: '9. Ước tính sinh khối trên mặt đất (Tấn/ha)', en: 'Estimated Biomass (Tons/ha)' },
      required: false,
      order: 9
    },
    {
      id: 'lq-10',
      name: 'has_threats',
      type: 'select_one',
      choiceListName: 'yes_no',
      label: { vi: '10. Có phát hiện dấu hiệu xâm hại rừng không?', en: 'Are there forest degradation threats?' },
      required: true,
      order: 10
    },
    {
      id: 'lq-11',
      name: 'threat_types',
      type: 'select_multiple',
      choiceListName: 'threat_list',
      relevant: "${has_threats} = 'yes'",
      label: { vi: '11. Các hành vi vi phạm ghi nhận được', en: 'Identified Threats' },
      required: true,
      order: 11
    },
    {
      id: 'lq-12',
      name: 'threat_photo',
      type: 'image',
      relevant: "${has_threats} = 'yes' and selected(${threat_types}, 'logging')",
      label: { vi: '12. Chụp ảnh vết chặt phá cây gỗ làm bằng chứng', en: 'Photo of Illegal Logging Evidence' },
      required: false,
      order: 12
    },
    {
      id: 'lq-13',
      name: 'threat_video',
      type: 'video',
      relevant: "${has_threats} = 'yes'",
      label: { vi: '13. Quay video hiện trường vi phạm lâm luật', en: 'Video Recording of Threat Site' },
      required: false,
      order: 13
    },
    {
      id: 'lq-14',
      name: 'group_ecological_end',
      type: 'end_group',
      label: { vi: 'Kết thúc nhóm sinh thái', en: 'End Ecological Group' },
      required: false,
      order: 14
    },
    {
      id: 'lq-15',
      name: 'tree_samples',
      type: 'begin_repeat',
      label: { vi: 'Khảo sát Ô Tiêu chuẩn Cây Mẫu (Repeat Group)', en: 'Sample Tree Plot Measurements' },
      hint: { vi: 'Thêm từng cây mẫu đo đếm trong ô tiêu chuẩn 500m²', en: 'Add sample tree measurements' },
      required: false,
      order: 15
    },
    {
      id: 'lq-16',
      name: 'tree_samples_end',
      type: 'end_repeat',
      label: { vi: 'Kết thúc ô tiêu chuẩn', en: 'End Repeat Plot' },
      required: false,
      order: 16
    },
    {
      id: 'lq-17',
      name: 'ranger_note',
      type: 'note',
      label: { vi: '17. Khuyến cáo an toàn tuần tra mùa mưa', en: 'Safety Patrol Recommendation' },
      hint: { vi: 'Chú ý địa hình dốc đứng có nguy cơ sạt lở cao khi có mưa lớn kéo dài.', en: 'High slope landslide danger.' },
      required: false,
      order: 17
    },
    {
      id: 'lq-18',
      name: 'ranger_ack',
      type: 'acknowledge',
      label: { vi: '18. Cán bộ tuần tra chịu trách nhiệm về tính xác thực của dữ liệu', en: 'Ranger certifies data veracity' },
      required: true,
      order: 18
    }
  ]
};

export const initialSubmissions: Submission[] = [
  {
    id: 'sub-1',
    submissionUuid: 'd4a5b6c7-8e9f-4a1b-9c2d-3e4f5a6b7c01',
    projectId: 'proj-1',
    formId: 'form-proj-1',
    formVersion: 'v1.2.0',
    submittedBy: initialUsers[1],
    deviceId: 'samsung-galaxy-a54',
    validationStatus: 'approved',
    submittedAt: '2026-10-31T14:25:00Z',
    updatedAt: '2026-10-31T14:30:00Z',
    location: { latitude: 13.9833, longitude: 108.0000, altitude: 740, accuracy: 3.8 },
    data: {
      surveyor_name: 'Nguyễn Văn An',
      survey_date: '2026-10-31',
      household_head: 'Rơ Châm H’Bích',
      head_gender: 'female',
      head_age: 46,
      phone_number: '0988123456',
      has_farming: 'yes',
      farming_area: 3200,
      crops_cultivated: ['rice', 'coffee'],
      has_irrigation: 'yes',
      water_source_main: 'well',
      household_members_count: 5,
      household_members: [
        { name: 'Nay Đơ', relation: 'Chồng', age: 48, occupation: 'Làm nông' },
        { name: 'Rơ Châm H’Bảo', relation: 'Con gái', age: 19, occupation: 'Sinh viên' },
        { name: 'Rơ Châm H’Loan', relation: 'Con gái', age: 14, occupation: 'Học sinh' }
      ],
      notes: 'Hộ thuộc diện làm ăn khá, đang trồng thêm cà phê xen canh chuối.',
      consent_ack: 'true'
    },
    attachments: [
      {
        id: 'att-1',
        submissionId: 'sub-1',
        fileName: 'nha_ro_cham_hbich.jpg',
        fileType: 'image',
        mimeType: 'image/jpeg',
        fileSize: 2450000,
        url: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=600&q=80',
        createdAt: '2026-10-31T14:25:00Z'
      }
    ]
  },
  {
    id: 'sub-2',
    submissionUuid: 'd4a5b6c7-8e9f-4a1b-9c2d-3e4f5a6b7c02',
    projectId: 'proj-1',
    formId: 'form-proj-1',
    formVersion: 'v1.2.0',
    submittedBy: initialUsers[1],
    deviceId: 'samsung-galaxy-a54',
    validationStatus: 'submitted',
    submittedAt: '2026-10-31T13:10:00Z',
    updatedAt: '2026-10-31T13:10:00Z',
    location: { latitude: 14.0150, longitude: 108.0210, altitude: 780, accuracy: 5.2 },
    data: {
      surveyor_name: 'Nguyễn Văn An',
      survey_date: '2026-10-31',
      household_head: 'Siu Ksor BLun',
      head_gender: 'male',
      head_age: 52,
      phone_number: '0977234567',
      has_farming: 'yes',
      farming_area: 1800,
      crops_cultivated: ['corn', 'cassava'],
      has_irrigation: 'no',
      water_source_main: 'stream',
      household_members_count: 6,
      notes: 'Gia đình phản ánh nguồn nước suối vào mùa khô thiếu hụt nghiêm trọng.',
      consent_ack: 'true'
    },
    attachments: [
      {
        id: 'att-2',
        submissionId: 'sub-2',
        fileName: 'ghi_am_phong_van_siu_ksor.mp3',
        fileType: 'audio',
        mimeType: 'audio/mpeg',
        fileSize: 4500000,
        url: 'https://actions.google.com/sounds/v1/ambiences/outdoor_ambience.ogg',
        createdAt: '2026-10-31T13:10:00Z'
      }
    ]
  },
  {
    id: 'sub-3',
    submissionUuid: 'd4a5b6c7-8e9f-4a1b-9c2d-3e4f5a6b7c03',
    projectId: 'proj-1',
    formId: 'form-proj-1',
    formVersion: 'v1.2.0',
    submittedBy: initialUsers[1],
    deviceId: 'samsung-galaxy-a54',
    validationStatus: 'flagged',
    submittedAt: '2026-10-30T10:15:00Z',
    updatedAt: '2026-10-30T11:00:00Z',
    location: { latitude: 13.9650, longitude: 107.9800, altitude: 720, accuracy: 4.1 },
    data: {
      surveyor_name: 'Nguyễn Văn An',
      survey_date: '2026-10-30',
      household_head: 'Nay Đinh Drông',
      head_gender: 'male',
      head_age: 19,
      phone_number: '',
      has_farming: 'no',
      water_source_main: 'tap',
      household_members_count: 2,
      notes: 'Chủ hộ còn trẻ, mới lập gia đình, chưa có đất sản xuất riêng.',
      consent_ack: 'true'
    },
    attachments: []
  },
  {
    id: 'sub-4',
    submissionUuid: 'd4a5b6c7-8e9f-4a1b-9c2d-3e4f5a6b7c04',
    projectId: 'proj-1',
    formId: 'form-proj-1',
    formVersion: 'v1.2.0',
    submittedBy: initialUsers[1],
    deviceId: 'xiaomi-redmi-note',
    validationStatus: 'approved',
    submittedAt: '2026-10-29T15:45:00Z',
    updatedAt: '2026-10-29T16:00:00Z',
    location: { latitude: 14.0500, longitude: 108.0500, altitude: 810, accuracy: 3.2 },
    data: {
      surveyor_name: 'Nguyễn Văn An',
      survey_date: '2026-10-29',
      household_head: 'Kpă H’Hoa',
      head_gender: 'female',
      head_age: 38,
      phone_number: '0912345678',
      has_farming: 'yes',
      farming_area: 5000,
      crops_cultivated: ['coffee', 'pepper'],
      has_irrigation: 'yes',
      water_source_main: 'well',
      household_members_count: 4,
      notes: 'Mô hình kinh tế mẫu của xã, vườn tiêu đạt năng suất cao.',
      consent_ack: 'true'
    },
    attachments: [
      {
        id: 'att-3',
        submissionId: 'sub-4',
        fileName: 'vuon_tieu_kpa_hhoa.jpg',
        fileType: 'image',
        mimeType: 'image/jpeg',
        fileSize: 3100000,
        url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=600&q=80',
        createdAt: '2026-10-29T15:45:00Z'
      }
    ]
  },
  {
    id: 'sub-5',
    submissionUuid: 'd4a5b6c7-8e9f-4a1b-9c2d-3e4f5a6b7c05',
    projectId: 'proj-1',
    formId: 'form-proj-1',
    formVersion: 'v1.2.0',
    submittedBy: initialUsers[1],
    deviceId: 'xiaomi-redmi-note',
    validationStatus: 'rejected',
    submittedAt: '2026-10-28T09:20:00Z',
    updatedAt: '2026-10-28T14:10:00Z',
    location: { latitude: 13.9900, longitude: 108.0100, altitude: 755, accuracy: 12.0 },
    data: {
      surveyor_name: 'Nguyễn Văn An',
      survey_date: '2026-10-28',
      household_head: 'Test Trùng Lặp',
      head_gender: 'male',
      head_age: 25,
      phone_number: '0000000000',
      has_farming: 'no',
      water_source_main: 'tap',
      household_members_count: 1,
      notes: 'Bản ghi thử nghiệm hệ thống, không phải hộ dân thật.',
      consent_ack: 'true'
    },
    attachments: []
  },
  {
    id: 'sub-6',
    submissionUuid: 'd4a5b6c7-8e9f-4a1b-9c2d-3e4f5a6b7c06',
    projectId: 'proj-1',
    formId: 'form-proj-1',
    formVersion: 'v1.2.0',
    submittedBy: initialUsers[1],
    deviceId: 'samsung-galaxy-a54',
    validationStatus: 'approved',
    submittedAt: '2026-10-31T14:40:00Z',
    updatedAt: '2026-10-31T14:40:00Z',
    location: { latitude: 13.9836, longitude: 108.0005, altitude: 742, accuracy: 2.5 },
    data: {
      surveyor_name: 'Nguyễn Văn An',
      survey_date: '2026-10-31',
      household_head: 'Rơ Mah Pil',
      head_gender: 'female',
      head_age: 41,
      phone_number: '0988654321',
      has_farming: 'yes',
      farming_area: 2800,
      crops_cultivated: ['coffee', 'pepper'],
      has_irrigation: 'yes',
      water_source_main: 'well',
      household_members_count: 4,
      notes: 'Hộ lân cận hộ Rơ Châm H’Bích, cùng cụm canh tác cà phê Robusta.',
      consent_ack: 'true'
    },
    attachments: []
  },
  {
    id: 'sub-7',
    submissionUuid: 'd4a5b6c7-8e9f-4a1b-9c2d-3e4f5a6b7c07',
    projectId: 'proj-1',
    formId: 'form-proj-1',
    formVersion: 'v1.2.0',
    submittedBy: initialUsers[1],
    deviceId: 'samsung-galaxy-a54',
    validationStatus: 'submitted',
    submittedAt: '2026-10-31T15:00:00Z',
    updatedAt: '2026-10-31T15:00:00Z',
    location: { latitude: 13.9840, longitude: 108.0012, altitude: 745, accuracy: 3.1 },
    data: {
      surveyor_name: 'Nguyễn Văn An',
      survey_date: '2026-10-31',
      household_head: 'Puih Phin',
      head_gender: 'male',
      head_age: 50,
      phone_number: '0977889900',
      has_farming: 'yes',
      farming_area: 3500,
      crops_cultivated: ['rice', 'corn'],
      has_irrigation: 'no',
      water_source_main: 'stream',
      household_members_count: 5,
      notes: 'Hộ cùng cụm làng Pleiku, mong muốn tham gia dự án cấp nước.',
      consent_ack: 'true'
    },
    attachments: []
  },
  {
    id: 'sub-8',
    submissionUuid: 'd4a5b6c7-8e9f-4a1b-9c2d-3e4f5a6b7c08',
    projectId: 'proj-1',
    formId: 'form-proj-1',
    formVersion: 'v1.2.0',
    submittedBy: initialUsers[1],
    deviceId: 'lenovo-thinkpad-office',
    validationStatus: 'submitted',
    submittedAt: '2026-10-31T15:30:00Z',
    updatedAt: '2026-10-31T15:30:00Z',
    data: {
      surveyor_name: 'Trần Thị Mai',
      survey_date: '2026-10-31',
      household_head: 'Đinh Thị H’Lan (Phỏng vấn Văn phòng)',
      head_gender: 'female',
      head_age: 33,
      phone_number: '0911223344',
      has_farming: 'no',
      water_source_main: 'tap',
      household_members_count: 3,
      notes: 'Hộ phỏng vấn trực tiếp tại UBND xã, không thực hiện đo GPS thực địa.',
      consent_ack: 'true'
    },
    attachments: []
  }
];

export const initialWebhooks: WebhookConfig[] = [
  {
    id: 'wh-1',
    projectId: 'proj-1',
    name: 'Đồng bộ Dữ liệu Cổng Dân Cư Tỉnh Gia Lai',
    targetUrl: 'https://api.gialai.gov.vn/v1/surveys/munashi-webhook',
    secretToken: 'whsec_a8f9c2e1b4d74a90823cde8821908a12',
    isActive: true,
    events: ['submission.created', 'submission.validated'],
    createdAt: '2026-07-01T10:00:00Z'
  }
];

export const initialWebhookDeliveries: WebhookDelivery[] = [
  {
    id: 'del-1',
    webhookId: 'wh-1',
    submissionUuid: 'd4a5b6c7-8e9f-4a1b-9c2d-3e4f5a6b7c01',
    eventType: 'submission.created',
    responseCode: 200,
    status: 'success',
    deliveredAt: '2026-10-31T14:25:05Z',
    durationMs: 312
  },
  {
    id: 'del-2',
    webhookId: 'wh-1',
    submissionUuid: 'd4a5b6c7-8e9f-4a1b-9c2d-3e4f5a6b7c02',
    eventType: 'submission.created',
    responseCode: 504,
    status: 'failed',
    deliveredAt: '2026-10-31T13:10:15Z',
    durationMs: 5000,
    error: 'Gateway Timeout from target server'
  }
];

export const initialAiJobs: AiProcessingJob[] = [
  {
    id: 'ai-1',
    submissionId: 'sub-2',
    attachmentId: 'att-2',
    taskType: 'transcription',
    status: 'completed',
    inputSnippet: 'ghi_am_phong_van_siu_ksor.mp3 (Thời lượng: 2m 45s)',
    resultText: 'Bà con ở làng Dek Jieng mong muốn có đường điện kéo ra rẫy cà phê, và được hỗ trợ giống lúa chịu hạn. Nguồn nước sinh hoạt vào tháng 3 tháng 4 khô cạn lắm, phải đi chở nước xa 3 cây số.',
    confidenceScore: 0.94,
    startedAt: '2026-10-31T13:11:00Z',
    completedAt: '2026-10-31T13:11:42Z'
  }
];

export const initialAuditLogs: AuditLog[] = [
  {
    id: 'aud-1',
    userId: 'u-1',
    userName: 'Lê Đức Thắng (Admin)',
    action: 'VALIDATE_SUBMISSION',
    resourceType: 'Submission',
    resourceId: 'sub-1',
    ipAddress: '14.241.120.45',
    timestamp: '2026-10-31T14:30:00Z',
    changesDiff: {
      validationStatus: { before: 'submitted', after: 'approved' }
    }
  },
  {
    id: 'aud-2',
    userId: 'u-1',
    userName: 'Lê Đức Thắng (Admin)',
    action: 'DEPLOY_FORM',
    resourceType: 'FormAsset',
    resourceId: 'form-proj-1',
    ipAddress: '14.241.120.45',
    timestamp: '2026-10-31T14:00:00Z',
    changesDiff: {
      version: { before: 'v1.1.0', after: 'v1.2.0' }
    }
  },
  {
    id: 'aud-3',
    userId: 'u-2',
    userName: 'Nguyễn Văn An (Điều tra viên)',
    action: 'LOGIN',
    resourceType: 'Session',
    resourceId: 'sess-88',
    ipAddress: '113.161.72.18',
    timestamp: '2026-10-31T08:15:00Z'
  },
  {
    id: 'aud-4',
    userId: 'u-1',
    userName: 'Lê Đức Thắng (Admin)',
    action: 'EXPORT_DATA',
    resourceType: 'Project',
    resourceId: 'proj-1',
    ipAddress: '14.241.120.45',
    timestamp: '2026-10-31T09:30:00Z',
    changesDiff: {
      format: { before: null, after: 'xlsx' },
      recordCount: { before: 0, after: 48 }
    }
  },
  {
    id: 'aud-5',
    userId: 'u-1',
    userName: 'Lê Đức Thắng (Admin)',
    action: 'UPDATE_PERMISSION',
    resourceType: 'ProjectPermission',
    resourceId: 'perm-u2',
    ipAddress: '14.241.120.45',
    timestamp: '2026-10-31T10:15:00Z',
    changesDiff: {
      permission: { before: 'view_submissions', after: 'validate_submissions' }
    }
  },
  {
    id: 'aud-6',
    userId: 'u-2',
    userName: 'Nguyễn Văn An (Điều tra viên)',
    action: 'EDIT_SUBMISSION',
    resourceType: 'Submission',
    resourceId: 'sub-2',
    ipAddress: '113.161.72.18',
    timestamp: '2026-10-31T11:45:00Z',
    changesDiff: {
      crop_type: { before: 'lua_nuoc', after: 'ca_phe_robusta' }
    }
  }
];

export const initialSystemMetrics: SystemMetrics = {
  serverStatus: 'healthy',
  dbStatus: 'connected',
  redisStatus: 'connected',
  celeryWorkers: 4,
  totalProjects: 4,
  totalSubmissions: 48,
  storageUsedBytes: 1425000000, // 1.425 GB
  storageLimitBytes: 10737418240, // 10 GB
  cpuUsagePercent: 18.5,
  memoryUsagePercent: 34.2
};

export const initialApiTokens: ApiToken[] = [
  {
    id: 'tok-1',
    name: 'KoboCollect Mobile Sync Token',
    tokenPrefix: 'mns_live_8f9a2...',
    createdAt: '2026-06-12T10:00:00Z',
    lastUsedAt: '2026-10-31T14:25:00Z'
  },
  {
    id: 'tok-2',
    name: 'PowerBI Dashboard Connector',
    tokenPrefix: 'mns_live_3c4d1...',
    createdAt: '2026-08-20T15:30:00Z',
    lastUsedAt: '2026-10-30T18:00:00Z'
  }
];

// ------------------------------------------------------------------------------
// INITIAL FORM LIBRARY DATA (MODULE C)
// ------------------------------------------------------------------------------

export const initialLibraryCollections: LibraryCollection[] = [
  {
    id: 'col-un',
    name: 'Bộ Câu hỏi Chuẩn Liên Hợp Quốc (UN / WHO / UNICEF)',
    description: 'Tập hợp các module câu hỏi chuẩn hóa toàn cầu về WASH, y tế, dinh dưỡng và nhân trắc học.',
    color: '#0284c7', // Sky
    blockCount: 4,
    createdAt: '2026-01-15T08:00:00Z',
  },
  {
    id: 'col-vn',
    name: 'Chỉ tiêu Nông thôn Mới & Dân tộc Thiểu số Việt Nam',
    description: 'Chỉ số thu nhập hộ, nhà ở, đất sản xuất nông nghiệp và văn hóa bản địa theo Quyết định 263/QĐ-TTg.',
    color: '#16a34a', // Emerald
    blockCount: 3,
    createdAt: '2026-03-20T10:30:00Z',
  },
  {
    id: 'col-eco',
    name: 'Đo đạc Tài nguyên Rừng & Đất đai (Forestry & Ecology)',
    description: 'Chỉ tiêu trữ lượng các-bon, độ tàn che, sinh khối cây đứng và suy thoái rừng Tây Nguyên.',
    color: '#d97706', // Amber
    blockCount: 2,
    createdAt: '2026-05-10T14:15:00Z',
  },
];

export const initialLibraryBlocks: LibraryQuestionBlock[] = [
  {
    id: 'block-gps',
    title: 'Khối Tọa độ GPS & Định vị Thực địa',
    category: 'Vị trí GIS',
    description: 'Thu thập tọa độ vĩ độ/kinh độ, độ cao và bán kính chính xác kèm bản đồ vệ tinh.',
    questionCount: 2,
    tags: ['GPS', 'Geopoint', 'Bản đồ', 'GIS'],
    collectionId: 'col-un',
    createdAt: '2026-01-16T09:00:00Z',
    questions: [
      { id: 'lib-q-1', name: 'site_gps', type: 'geopoint', label: { vi: 'Tọa độ GPS điểm khảo sát thực địa', en: 'Site GPS Coordinates' }, required: true, order: 1 },
      { id: 'lib-q-2', name: 'gps_altitude', type: 'decimal', label: { vi: 'Độ cao so với mặt nước biển (mét)', en: 'Altitude (meters)' }, required: false, order: 2 },
    ],
  },
  {
    id: 'block-head',
    title: 'Khối Thông tin Chủ hộ & Nhân khẩu',
    category: 'Nhân khẩu',
    description: 'Ghi nhận họ tên, CCCD/CMND, giới tính, năm sinh và số điện thoại liên lạc.',
    questionCount: 4,
    tags: ['Chủ hộ', 'Nhân khẩu', 'Dân sinh'],
    collectionId: 'col-vn',
    createdAt: '2026-03-21T11:00:00Z',
    choiceLists: {
      gender_list: [
        { id: 'cg-1', name: 'male', label: { vi: 'Nam', en: 'Male' } },
        { id: 'cg-2', name: 'female', label: { vi: 'Nữ', en: 'Female' } },
        { id: 'cg-3', name: 'other', label: { vi: 'Khác', en: 'Other' } },
      ],
    },
    questions: [
      { id: 'lib-q-3', name: 'head_name', type: 'text', label: { vi: 'Họ và tên chủ hộ gia đình', en: 'Household Head Full Name' }, required: true, order: 1 },
      { id: 'lib-q-4', name: 'head_gender', type: 'select_one', choiceListName: 'gender_list', label: { vi: 'Giới tính chủ hộ', en: 'Gender of Head' }, required: true, order: 2 },
      { id: 'lib-q-5', name: 'head_age', type: 'integer', label: { vi: 'Tuổi của chủ hộ', en: 'Age of Head' }, constraint: '. >= 18 and . <= 120', constraintMessage: { vi: 'Tuổi từ 18-120', en: 'Age 18-120' }, required: true, order: 3 },
      { id: 'lib-q-6', name: 'phone_number', type: 'text', label: { vi: 'Số điện thoại liên lạc', en: 'Phone Number' }, required: false, order: 4 },
    ],
  },
  {
    id: 'block-consent',
    title: 'Khối Cam kết & Đồng ý Tham gia (Consent)',
    category: 'Pháp lý & Đạo đức',
    description: 'Đoạn ghi chú quyền bảo mật thông tin và ô tick xác nhận đồng ý phỏng vấn.',
    questionCount: 2,
    tags: ['Consent', 'Đạo đức', 'Bảo mật'],
    collectionId: 'col-un',
    createdAt: '2026-01-20T14:00:00Z',
    questions: [
      { id: 'lib-q-7', name: 'consent_note', type: 'note', label: { vi: 'Lời cam kết: Mọi thông tin cung cấp sẽ được bảo mật tuyệt đối theo chuẩn bảo vệ dữ liệu cá nhân.', en: 'Consent Statement: All data provided will remain strictly confidential.' }, required: false, order: 1 },
      { id: 'lib-q-8', name: 'consent_agreed', type: 'acknowledge', label: { vi: 'Tôi xác nhận người được phỏng vấn đã nghe rõ và đồng ý tham gia khảo sát', en: 'Respondent acknowledges and agrees to participate' }, required: true, order: 2 },
    ],
  },
  {
    id: 'block-wash',
    title: 'Khối Tiếp cận Nước sạch & Nhà tiêu (WASH)',
    category: 'WASH',
    description: 'Nguồn nước sinh hoạt gia đình và tình trạng tiếp cận nhà tiêu hợp vệ sinh.',
    questionCount: 2,
    tags: ['WASH', 'Nước sạch', 'Vệ sinh'],
    collectionId: 'col-un',
    createdAt: '2026-02-10T10:00:00Z',
    choiceLists: {
      water_type: [
        { id: 'cwt-1', name: 'tap', label: { vi: 'Nước máy công cộng', en: 'Piped Water' } },
        { id: 'cwt-2', name: 'well', label: { vi: 'Giếng khoan / đào', en: 'Well' } },
        { id: 'cwt-3', name: 'stream', label: { vi: 'Nước sông suối tự nhiên', en: 'Stream' } },
      ],
      latrine_type: [
        { id: 'clt-1', name: 'flush', label: { vi: 'Nhà tiêu tự hoại hợp vệ sinh', en: 'Flush Latrine' } },
        { id: 'clt-2', name: 'pit', label: { vi: 'Nhà tiêu đào hố đơn sơ', en: 'Pit Latrine' } },
        { id: 'clt-3', name: 'none', label: { vi: 'Không có nhà tiêu', en: 'No Latrine' } },
      ],
    },
    questions: [
      { id: 'lib-q-9', name: 'water_source', type: 'select_one', choiceListName: 'water_type', label: { vi: 'Nguồn nước sinh hoạt chính của gia đình', en: 'Primary Household Drinking Water Source' }, required: true, order: 1 },
      { id: 'lib-q-10', name: 'latrine_facility', type: 'select_one', choiceListName: 'latrine_type', label: { vi: 'Loại công trình vệ sinh hộ gia đình đang sử dụng', en: 'Type of Sanitation Facility' }, required: true, order: 2 },
    ],
  },
  {
    id: 'block-forestry',
    title: 'Khối Đo đạc Sinh thái Rừng (Forestry)',
    category: 'Lâm nghiệp',
    description: 'Độ che phủ tán rừng và ước tính sinh khối trên mặt đất.',
    questionCount: 2,
    tags: ['Rừng', 'Sinh thái', 'Sinh khối'],
    collectionId: 'col-eco',
    createdAt: '2026-05-12T16:00:00Z',
    questions: [
      { id: 'lib-q-11', name: 'forest_canopy', type: 'decimal', label: { vi: 'Độ che phủ của tán rừng (%)', en: 'Forest Canopy Cover (%)' }, required: true, constraint: '. >= 0 and . <= 100', constraintMessage: { vi: 'Độ che phủ từ 0 đến 100%', en: 'Canopy must be 0-100%' }, order: 1 },
      { id: 'lib-q-12', name: 'biomass_calc', type: 'calculate', calculation: '${forest_canopy} * 1.85', label: { vi: 'Ước tính sinh khối trên mặt đất (Tấn/ha)', en: 'Estimated Aboveground Biomass (t/ha)' }, required: false, order: 2 },
    ],
  },
];

export const initialLibraryTemplates: LibraryTemplate[] = [
  {
    id: 'tmpl-wash-1',
    title: 'Đánh giá Tiếp cận Nước sạch & Vệ sinh Môi trường (WASH Survey)',
    category: 'wash',
    sectorLabel: 'Nước sạch & Vệ sinh (WASH)',
    iconName: 'Droplets',
    description: 'Mẫu chuẩn đánh giá nguồn nước sinh hoạt, chất lượng giếng đào/khoan, công trình nhà tiêu và thói quen rửa tay bằng xà phòng theo khuyến nghị WHO/UNICEF.',
    questionCount: 6,
    languages: ['vi', 'en'],
    version: 'v2.1',
    downloads: 480,
    choiceLists: {
      water_primary: [
        { id: 'cp-1', name: 'tap', label: { vi: 'Nước máy công cộng', en: 'Piped Water' } },
        { id: 'cp-2', name: 'well', label: { vi: 'Giếng khoan / đào', en: 'Well' } },
        { id: 'cp-3', name: 'bottled', label: { vi: 'Nước đóng bình', en: 'Bottled Water' } },
      ],
      yes_no: [
        { id: 'yn-1', name: 'yes', label: { vi: 'Có', en: 'Yes' } },
        { id: 'yn-2', name: 'no', label: { vi: 'Không', en: 'No' } },
      ],
    },
    questions: [
      { id: 'tq-1', name: 'water_source_primary', type: 'select_one', choiceListName: 'water_primary', label: { vi: '1. Nguồn nước uống chính của gia đình trong mùa khô', en: '1. Primary dry-season drinking water source' }, required: true, order: 1 },
      { id: 'tq-2', name: 'water_collection_time', type: 'integer', label: { vi: '2. Thời gian đi lấy nước cả đi lẫn về (phút)', en: '2. Round-trip water fetching duration (minutes)' }, constraint: '. >= 0 and . <= 360', required: true, order: 2 },
      { id: 'tq-3', name: 'latrine_available', type: 'select_one', choiceListName: 'yes_no', label: { vi: '3. Hộ gia đình có công trình nhà tiêu hợp vệ sinh không?', en: '3. Does household have access to hygienic latrine?' }, required: true, order: 3 },
      { id: 'tq-4', name: 'handwash_soap', type: 'select_one', choiceListName: 'yes_no', label: { vi: '4. Điểm rửa tay có sẵn nước và xà phòng sát khuẩn?', en: '4. Handwashing station has soap and water?' }, required: true, order: 4 },
      { id: 'tq-5', name: 'gps_water_point', type: 'geopoint', label: { vi: '5. Tọa độ GPS nguồn nước tập trung', en: '5. Water point GPS coordinates' }, required: true, order: 5 },
      { id: 'tq-6', name: 'survey_notes', type: 'text', label: { vi: '6. Ghi chú hiện trường của điều tra viên', en: '6. Field enumerator notes' }, required: false, order: 6 },
    ],
  },
  {
    id: 'tmpl-agri-1',
    title: 'Khảo sát Nông hộ, Đất đai & An ninh Lương thực',
    category: 'agriculture',
    sectorLabel: 'Nông nghiệp & Nông thôn',
    iconName: 'Sprout',
    description: 'Điều tra cơ cấu diện tích canh tác, sản lượng cây trồng chủ lực (lúa, cà phê, hồ tiêu, sắn), kỹ thuật tưới và mức độ tiếp cận phân bón, thuốc BVTV.',
    questionCount: 6,
    languages: ['vi', 'en'],
    version: 'v1.4',
    downloads: 620,
    choiceLists: {
      crop_types: [
        { id: 'ct-1', name: 'rice', label: { vi: 'Lúa nước', en: 'Paddy Rice' } },
        { id: 'ct-2', name: 'coffee', label: { vi: 'Cà phê Robusta', en: 'Coffee' } },
        { id: 'ct-3', name: 'pepper', label: { vi: 'Hồ tiêu', en: 'Pepper' } },
      ],
    },
    questions: [
      { id: 'tq-7', name: 'total_land_area', type: 'decimal', label: { vi: '1. Tổng diện tích đất nông nghiệp đang canh tác (m²)', en: '1. Total agricultural cultivated area (m²)' }, constraint: '. > 0', required: true, order: 1 },
      { id: 'tq-8', name: 'primary_crop', type: 'select_one', choiceListName: 'crop_types', label: { vi: '2. Cây trồng mang lại nguồn thu nhập chính', en: '2. Primary cash/staple crop' }, required: true, order: 2 },
      { id: 'tq-9', name: 'annual_yield', type: 'decimal', label: { vi: '3. Sản lượng thu hoạch ước tính niên vụ vừa qua (tấn)', en: '3. Estimated harvest yield (tons)' }, required: true, order: 3 },
      { id: 'tq-10', name: 'income_from_crop', type: 'calculate', calculation: '${annual_yield} * 15', label: { vi: '4. Doanh thu ước tính từ cây trồng chính (triệu VNĐ)', en: '4. Estimated crop income (mil VND)' }, required: false, order: 4 },
      { id: 'tq-11', name: 'farm_location', type: 'geopoint', label: { vi: '5. Tọa độ GPS thửa đất canh tác chính', en: '5. Farm plot GPS coordinates' }, required: true, order: 5 },
      { id: 'tq-12', name: 'farm_photo', type: 'image', label: { vi: '6. Chụp ảnh quang cảnh đồng ruộng / rẫy', en: '6. Photo of field plot' }, required: false, order: 6 },
    ],
  },
  {
    id: 'tmpl-health-1',
    title: 'Tầm soát Dinh dưỡng & Sức khỏe Trẻ em Dưới 5 Tuổi',
    category: 'health',
    sectorLabel: 'Y tế & Dinh dưỡng',
    iconName: 'HeartPulse',
    description: 'Bộ công cụ nhân trắc học đo chiều cao, cân nặng, vòng cánh tay (MUAC), tiền sử tiêm chủng mở rộng và các đợt ốm trong 2 tuần qua.',
    questionCount: 5,
    languages: ['vi', 'en'],
    version: 'v3.0',
    downloads: 310,
    choiceLists: {
      child_gender: [
        { id: 'cg-1', name: 'male', label: { vi: 'Nam', en: 'Male' } },
        { id: 'cg-2', name: 'female', label: { vi: 'Nữ', en: 'Female' } },
      ],
    },
    questions: [
      { id: 'tq-13', name: 'child_dob', type: 'date', label: { vi: '1. Ngày tháng năm sinh của trẻ', en: '1. Child date of birth' }, required: true, order: 1 },
      { id: 'tq-14', name: 'child_gender', type: 'select_one', choiceListName: 'child_gender', label: { vi: '2. Giới tính của trẻ', en: '2. Child gender' }, required: true, order: 2 },
      { id: 'tq-15', name: 'weight_kg', type: 'decimal', label: { vi: '3. Cân nặng của trẻ (kg)', en: '3. Child weight (kg)' }, constraint: '. >= 1.5 and . <= 40', required: true, order: 3 },
      { id: 'tq-16', name: 'height_cm', type: 'decimal', label: { vi: '4. Chiều cao / Chiều dài nằm (cm)', en: '4. Child height / length (cm)' }, constraint: '. >= 40 and . <= 140', required: true, order: 4 },
      { id: 'tq-17', name: 'muac_mm', type: 'integer', label: { vi: '5. Vòng cánh tay MUAC (mm)', en: '5. Mid-Upper Arm Circumference (mm)' }, constraint: '. >= 80 and . <= 220', required: true, order: 5 },
    ],
  },
  {
    id: 'tmpl-emer-1',
    title: 'Đánh giá Nhanh Thiệt hại Bão lũ & Nhu cầu Cứu trợ Khẩn cấp',
    category: 'emergency',
    sectorLabel: 'Cứu trợ Khẩn cấp',
    iconName: 'ShieldAlert',
    description: 'Mẫu đánh giá cấp bách đa ngành sau thiên tai: mức độ hư hỏng nhà ở, mất mát lương thực, nước sạch, thuốc men và hỗ trợ tài chính cần ưu tiên.',
    questionCount: 5,
    languages: ['vi', 'en'],
    version: 'v1.1',
    downloads: 540,
    choiceLists: {
      damage_level: [
        { id: 'dl-1', name: 'complete', label: { vi: 'Sập đổ hoàn toàn (>70%)', en: 'Completely Destroyed' } },
        { id: 'dl-2', name: 'severe', label: { vi: 'Hư hỏng rất nặng (50-70%)', en: 'Severely Damaged' } },
        { id: 'dl-3', name: 'partial', label: { vi: 'Hư hỏng nhẹ (10-30%)', en: 'Partially Damaged' } },
      ],
    },
    questions: [
      { id: 'tq-18', name: 'house_damage_level', type: 'select_one', choiceListName: 'damage_level', label: { vi: '1. Mức độ hư hỏng của công trình nhà ở', en: '1. Housing damage severity' }, required: true, order: 1 },
      { id: 'tq-19', name: 'displaced_count', type: 'integer', label: { vi: '2. Số nhân khẩu phải sơ tán khỏi nơi cư trú', en: '2. Displaced persons count' }, constraint: '. >= 0', required: true, order: 2 },
      { id: 'tq-20', name: 'food_days_left', type: 'integer', label: { vi: '3. Lương thực dự trữ còn đủ sử dụng trong bao nhiêu ngày?', en: '3. Remaining days of food stock' }, constraint: '. >= 0', required: true, order: 3 },
      { id: 'tq-21', name: 'damage_photo', type: 'image', label: { vi: '4. Chụp ảnh hiện trường thiệt hại', en: '4. Photo of damage evidence' }, required: true, order: 4 },
      { id: 'tq-22', name: 'gps_damage_site', type: 'geopoint', label: { vi: '5. Tọa độ GPS địa điểm bị ảnh hưởng', en: '5. Damage site GPS coordinates' }, required: true, order: 5 },
    ],
  },
];

// ------------------------------------------------------------------------------
// INITIAL DYNAMIC DATA ATTACHMENTS & MEDIA (MODULE E)
// ------------------------------------------------------------------------------

export const initialDataAttachments: DynamicDataAttachment[] = [
  {
    id: 'att-1',
    projectId: 'proj-1',
    name: 'enterprises.csv',
    sourceProjectId: 'proj-2',
    sourceProjectTitle: 'Phiếu Điều tra Cơ sở Sản xuất & Doanh nghiệp 2026',
    exportFormat: 'csv',
    selectedFields: ['_id', 'biz_name', 'biz_sector', 'monthly_revenue'],
    keyField: '_id',
    autoSync: true,
    recordCount: 14,
    syncStatus: 'synced',
    lastSyncedAt: '2026-10-31T12:00:00Z',
  },
  {
    id: 'att-2',
    projectId: 'proj-3',
    name: 'households_register.csv',
    sourceProjectId: 'proj-1',
    sourceProjectTitle: 'Khảo sát Nông nghiệp & Dân sinh Gia Lai 2026',
    exportFormat: 'csv',
    selectedFields: ['_id', 'surveyor_name', 'household_head', 'gps_location'],
    keyField: '_id',
    autoSync: true,
    recordCount: 48,
    syncStatus: 'synced',
    lastSyncedAt: '2026-10-31T14:30:00Z',
  },
];

export const initialStaticMedia: StaticMediaAttachment[] = [
  {
    id: 'med-1',
    projectId: 'proj-1',
    fileName: 'communes_gia_lai.csv',
    fileSize: 14500,
    fileType: 'csv',
    uploadedAt: '2026-06-16T08:00:00Z',
    uploadedBy: 'Lê Đức Thắng (Admin)',
    url: '/media/communes_gia_lai.csv',
  },
  {
    id: 'med-2',
    projectId: 'proj-1',
    fileName: 'vietnam_boundaries.geojson',
    fileSize: 148900,
    fileType: 'geojson',
    uploadedAt: '2026-07-01T10:00:00Z',
    uploadedBy: 'Lê Đức Thắng (Admin)',
    url: '/media/vietnam_boundaries.geojson',
  },
  {
    id: 'med-3',
    projectId: 'proj-3',
    fileName: 'species_identification_guide.pdf',
    fileSize: 840000,
    fileType: 'other',
    uploadedAt: '2026-09-12T15:00:00Z',
    uploadedBy: 'Trần Thị Thu Thảo',
    url: '/media/species_guide.pdf',
  },
];


export const MockStore = {
  getUsers: () => getStoredOr('users', initialUsers),
  saveUsers: (users: User[]) => saveStored('users', users),

  getOrganizations: () => getStoredOr('organizations', initialOrganizations),
  saveOrganizations: (orgs: Organization[]) => saveStored('organizations', orgs),

  getProjects: () => getStoredOr('projects', initialProjects),
  saveProjects: (projs: Project[]) => saveStored('projects', projs),

  getFormSchema: (projectId: string) => {
    const all = getStoredOr<Record<string, FormSchema>>('form_schemas', { 
      'proj-1': initialFormSchema,
      'proj-2': businessFormSchema,
      'proj-3': landForestryFormSchema
    });
    return all[projectId] || { ...initialFormSchema, projectId, id: `form-${projectId}` };
  },
  saveFormSchema: (projectId: string, schema: FormSchema) => {
    const all = getStoredOr<Record<string, FormSchema>>('form_schemas', { 
      'proj-1': initialFormSchema,
      'proj-2': businessFormSchema,
      'proj-3': landForestryFormSchema
    });
    all[projectId] = schema;
    saveStored('form_schemas', all);
  },

  getSubmissions: (projectId?: string) => {
    let all = getStoredOr('submissions', initialSubmissions);
    if (all.length < initialSubmissions.length) {
      const existingIds = new Set(all.map((s: Submission) => s.id));
      const missing = initialSubmissions.filter(s => !existingIds.has(s.id));
      if (missing.length > 0) {
        all = [...all, ...missing];
        saveStored('submissions', all);
      }
    }
    return projectId ? all.filter(s => s.projectId === projectId) : all;
  },
  saveSubmissions: (subs: Submission[]) => saveStored('submissions', subs),

  getWebhooks: (projectId: string) => {
    const all = getStoredOr('webhooks', initialWebhooks);
    return all.filter(w => w.projectId === projectId);
  },
  saveWebhooks: (whs: WebhookConfig[]) => saveStored('webhooks', whs),

  getWebhookDeliveries: () => getStoredOr('webhook_deliveries', initialWebhookDeliveries),
  saveWebhookDeliveries: (dels: WebhookDelivery[]) => saveStored('webhook_deliveries', dels),

  getAiJobs: () => getStoredOr('ai_jobs', initialAiJobs),
  saveAiJobs: (jobs: AiProcessingJob[]) => saveStored('ai_jobs', jobs),

  getAuditLogs: () => {
    let all = getStoredOr('audit_logs', initialAuditLogs);
    if (all.length < initialAuditLogs.length) {
      const existingIds = new Set(all.map((l: AuditLog) => l.id));
      const missing = initialAuditLogs.filter(l => !existingIds.has(l.id));
      if (missing.length > 0) {
        all = [...all, ...missing];
        saveStored('audit_logs', all);
      }
    }
    return all;
  },
  saveAuditLogs: (logs: AuditLog[]) => saveStored('audit_logs', logs),

  getSystemMetrics: () => getStoredOr('system_metrics', initialSystemMetrics),

  getApiTokens: () => getStoredOr('api_tokens', initialApiTokens),
  saveApiTokens: (tokens: ApiToken[]) => saveStored('api_tokens', tokens),

  // Form Library (Module C)
  getLibraryTemplates: () => getStoredOr('library_templates', initialLibraryTemplates),
  saveLibraryTemplates: (tmpls: LibraryTemplate[]) => saveStored('library_templates', tmpls),

  getLibraryBlocks: () => getStoredOr('library_blocks', initialLibraryBlocks),
  saveLibraryBlocks: (blocks: LibraryQuestionBlock[]) => saveStored('library_blocks', blocks),

  getLibraryCollections: () => getStoredOr('library_collections', initialLibraryCollections),
  saveLibraryCollections: (cols: LibraryCollection[]) => saveStored('library_collections', cols),

  // Data Attachments & Media (Module E)
  getDataAttachments: (projectId?: string) => {
    const all = getStoredOr('data_attachments', initialDataAttachments);
    return projectId ? all.filter(a => a.projectId === projectId) : all;
  },
  saveDataAttachments: (attachments: DynamicDataAttachment[]) => saveStored('data_attachments', attachments),

  getStaticMedia: (projectId?: string) => {
    const all = getStoredOr('static_media', initialStaticMedia);
    return projectId ? all.filter(m => m.projectId === projectId) : all;
  },
  saveStaticMedia: (media: StaticMediaAttachment[]) => saveStored('static_media', media),

  // Collaborators & Permissions (Module F)
  getCollaborators: (projectId: string): ProjectCollaborator[] => {
    const all = getStoredOr<Record<string, ProjectCollaborator[]>>('project_collaborators', {
      'proj-1': [
        { id: 'col-1', projectId: 'proj-1', userId: initialUsers[0].id, user: initialUsers[0], permissionLevel: 'manager', grantedAt: '2026-06-10T08:00:00Z' },
        { id: 'col-2', projectId: 'proj-1', userId: initialUsers[1].id, user: initialUsers[1], permissionLevel: 'collector', rowLevelRestriction: true, grantedAt: '2026-06-15T09:00:00Z' },
        { id: 'col-3', projectId: 'proj-1', userId: initialUsers[2].id, user: initialUsers[2], permissionLevel: 'analyst', grantedAt: '2026-07-01T10:00:00Z' },
      ]
    });
    return all[projectId] || [
      { id: 'col-default', projectId, userId: initialUsers[0].id, user: initialUsers[0], permissionLevel: 'manager', grantedAt: new Date().toISOString() }
    ];
  },
  saveCollaborators: (projectId: string, list: ProjectCollaborator[]) => {
    const all = getStoredOr<Record<string, ProjectCollaborator[]>>('project_collaborators', {});
    all[projectId] = list;
    saveStored('project_collaborators', all);
  },

  // Ownership History (Module G)
  getOwnershipHistory: (projectId: string): OwnershipTransferRecord[] => {
    const all = getStoredOr<Record<string, OwnershipTransferRecord[]>>('ownership_history', {
      'proj-1': [
        {
          id: 'ot-1',
          projectId: 'proj-1',
          previousOwnerId: 'u-root',
          previousOwnerName: 'Ban Quản trị Munashi',
          newOwnerId: 'u-1',
          newOwnerName: 'Lê Đức Thắng (Admin)',
          transferredAt: '2026-06-01T08:00:00Z',
          reason: 'Khởi tạo và bàn giao quyền quản lý dự án thực địa Gia Lai'
        }
      ]
    });
    return all[projectId] || [];
  },
  saveOwnershipHistory: (projectId: string, list: OwnershipTransferRecord[]) => {
    const all = getStoredOr<Record<string, OwnershipTransferRecord[]>>('ownership_history', {});
    all[projectId] = list;
    saveStored('ownership_history', all);
  },
};
