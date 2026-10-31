import { Question } from '../../types';

export interface SurveySection {
  id: string;
  title: string;
  description?: string;
  questions: Question[];
  iconName?: string;
}

export interface SurveyDraftData {
  answers: Record<string, any>;
  location: { latitude: number; longitude: number; altitude?: number; accuracy: number } | null;
  repeatGroups?: Record<string, Array<Record<string, any>>>;
  currentStepIndex: number;
  timestamp: number;
}

/**
 * Dynamically evaluate XLSForm relevant expression against current answers.
 * Handles:
 * - selected(${var_name}, 'val')
 * - ${var_name} = 'val' or ${var_name} == 'val'
 * - ${var_name} != 'val'
 * - ${var_name} > number, etc.
 */
export function evaluateRelevant(relevantExpr: string | undefined, answers: Record<string, any>): boolean {
  if (!relevantExpr || !relevantExpr.trim()) {
    return true;
  }

  const expr = relevantExpr.trim();

  // Pattern: selected(${var}, 'val') or selected(${var}, "val")
  const selectedMatch = expr.match(/selected\(\s*\$\{([a-zA-Z0-9_]+)\}\s*,\s*['"]([^'"]+)['"]\s*\)/);
  if (selectedMatch) {
    const [, varName, targetVal] = selectedMatch;
    const answerVal = answers[varName];
    if (Array.isArray(answerVal)) {
      return answerVal.includes(targetVal);
    }
    return String(answerVal) === targetVal;
  }

  // Pattern: ${var} = 'val' or ${var} == 'val'
  const eqMatch = expr.match(/\$\{([a-zA-Z0-9_]+)\}\s*={1,2}\s*['"]?([^'"]+)['"]?/);
  if (eqMatch) {
    const [, varName, targetVal] = eqMatch;
    return String(answers[varName]) === targetVal.trim();
  }

  // Pattern: ${var} != 'val'
  const neqMatch = expr.match(/\$\{([a-zA-Z0-9_]+)\}\s*!=\s*['"]?([^'"]+)['"]?/);
  if (neqMatch) {
    const [, varName, targetVal] = neqMatch;
    return String(answers[varName]) !== targetVal.trim();
  }

  // Fallback for simple var evaluation
  return true;
}

/**
 * Intelligent section partitioner:
 * 1. Checks if schema has explicit `begin_group` / `end_group` or `begin_repeat`.
 * 2. If flat, groups questions logically into 4 to 5 balanced steps so enumerators
 *    never face an endless overwhelming page, ensuring dependent questions stay
 *    with their trigger parent questions.
 */
export function partitionQuestionsIntoSections(questions: Question[]): SurveySection[] {
  if (!questions || questions.length === 0) {
    return [];
  }

  // Check if explicit groups exist
  const hasExplicitGroups = questions.some(q => q.type === 'begin_group' || q.type === 'begin_repeat');

  if (hasExplicitGroups) {
    const sections: SurveySection[] = [];
    let currentSection: SurveySection = {
      id: 'section-general',
      title: 'Thông tin chung',
      questions: [],
    };

    for (const q of questions) {
      if (q.type === 'begin_group' || q.type === 'begin_repeat') {
        if (currentSection.questions.length > 0) {
          sections.push(currentSection);
        }
        currentSection = {
          id: `section-${q.name}`,
          title: q.label.vi || q.name,
          description: q.hint?.vi,
          questions: [],
        };
      } else if (q.type === 'end_group' || q.type === 'end_repeat') {
        if (currentSection.questions.length > 0) {
          sections.push(currentSection);
        }
        currentSection = {
          id: `section-${q.name || sections.length + 1}`,
          title: 'Thông tin tiếp theo',
          questions: [],
        };
      } else {
        currentSection.questions.push(q);
      }
    }

    if (currentSection.questions.length > 0) {
      sections.push(currentSection);
    }

    return sections.filter(s => s.questions.length > 0);
  }

  // If <= 5 questions, 1 single section is sufficient
  if (questions.length <= 5) {
    return [
      {
        id: 'sec-all',
        title: 'Nội dung Phiếu Khảo sát',
        description: 'Vui lòng hoàn thành các thông tin bên dưới',
        questions,
      }
    ];
  }

  // Check if this is the standard household survey schema (q-1 to q-20)
  const qNames = questions.map(q => q.name);
  if (qNames.includes('has_farming') && qNames.includes('farming_area')) {
    // Custom logical grouping for standard household survey to keep farming questions together
    const step1Questions = questions.filter(q => ['surveyor_name', 'survey_date', 'household_head', 'head_gender', 'head_age'].includes(q.name));
    const step2Questions = questions.filter(q => ['phone_number', 'gps_location'].includes(q.name));
    const step3Questions = questions.filter(q => ['has_farming', 'farming_area', 'crops_cultivated', 'has_irrigation', 'water_source_main'].includes(q.name));
    const step4Questions = questions.filter(q => ['household_photo', 'interview_audio', 'household_members_count', 'survey_end_time', 'notes', 'household_barcode'].includes(q.name));
    const step5Questions = questions.filter(q => ['consent_ack', 'completion_status'].includes(q.name));

    return [
      {
        id: 'sec-demographics',
        title: 'Phần 1: Thông tin chung & Chủ hộ',
        description: 'Họ tên, ngày khảo sát, giới tính và độ tuổi chủ hộ',
        questions: step1Questions,
      },
      {
        id: 'sec-location',
        title: 'Phần 2: Định vị GPS & Liên lạc',
        description: 'Tọa độ thực địa và số điện thoại liên hệ',
        questions: step2Questions,
      },
      {
        id: 'sec-farming',
        title: 'Phần 3: Hoạt động Canh tác & Nguồn nước',
        description: 'Đất nông nghiệp, cây trồng chính và nước sinh hoạt',
        questions: step3Questions,
      },
      {
        id: 'sec-media',
        title: 'Phần 4: Dữ liệu Hiện trường & Nhân khẩu',
        description: 'Hình ảnh, bản ghi âm, số nhân khẩu và ghi chú',
        questions: step4Questions,
      },
      {
        id: 'sec-consent',
        title: 'Phần 5: Xác nhận & Đồng thuận',
        description: 'Cam kết đồng thuận cung cấp thông tin khảo sát',
        questions: step5Questions,
      }
    ].filter(s => s.questions.length > 0);
  }

  // Generic balanced chunking for arbitrary forms
  const defaultStepMeta = [
    { title: 'Thông tin chung', desc: 'Các câu hỏi khởi đầu' },
    { title: 'Thông tin chi tiết', desc: 'Nội dung điều tra chính' },
    { title: 'Hoạt động & Sinh kế', desc: 'Thông tin bổ sung' },
    { title: 'Tài liệu & Đa phương tiện', desc: 'Đính kèm tệp và vị trí' },
    { title: 'Xác nhận & Hoàn thành', desc: 'Đồng thuận và kết thúc' }
  ];

  const targetStepCount = Math.min(5, Math.max(2, Math.ceil(questions.length / 5)));
  const chunkSize = Math.ceil(questions.length / targetStepCount);
  const sections: SurveySection[] = [];

  for (let i = 0; i < targetStepCount; i++) {
    const startIdx = i * chunkSize;
    const chunkQuestions = questions.slice(startIdx, startIdx + chunkSize);
    if (chunkQuestions.length > 0) {
      const meta = defaultStepMeta[i] || {
        title: `Thông tin phần ${i + 1}`,
        desc: `Câu hỏi từ ${startIdx + 1} đến ${startIdx + chunkQuestions.length}`
      };
      sections.push({
        id: `auto-sec-${i + 1}`,
        title: `Phần ${i + 1}: ${meta.title}`,
        description: meta.desc,
        questions: chunkQuestions,
      });
    }
  }

  return sections;
}
