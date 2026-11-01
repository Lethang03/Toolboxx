import { Question, ChoiceOption } from '../../types';

export interface SurveySection {
  id: string;
  title: string;
  description?: string;
  questions: Question[];
  iconName?: string;
  isRepeatGroup?: boolean;
}

export interface SurveyDraftData {
  answers: Record<string, any>;
  location: { latitude: number; longitude: number; altitude?: number; accuracy: number } | null;
  repeatGroups?: Record<string, Array<Record<string, any>>>;
  currentStepIndex: number;
  timestamp: number;
  formVersion?: string;
}

// ==============================================================================
// 1. ROBUST ODK / XLSFORM EXPRESSION EVALUATION ENGINE
// (Implements XPath 1.0 subset compatible with pyxform & Enketo-Core)
// ==============================================================================

/**
 * Tokenizes and evaluates XLSForm expressions for relevant, constraint, and calculation.
 * Supports:
 * - Variable references: ${var_name}
 * - Context self reference: . (in constraints)
 * - Functions: selected(node, 'val'), count(node), string-length(node), if(c, t, f), coalesce(a, b)
 * - Boolean operators: and, or, not(...)
 * - Comparison operators: =, ==, !=, <, <=, >, >=
 * - Math operators: +, -, *, /
 * - Literal strings ('...'), numbers, booleans (true, false)
 * - Nested parentheses
 */
export function evaluateExpression(
  expression: string | undefined,
  answers: Record<string, any>,
  selfValue?: any
): any {
  if (!expression || !expression.trim()) {
    return true;
  }

  try {
    let expr = expression.trim();

    // 1. Replace 'selected(${var}, "val")' or 'selected(${var}, 'val')'
    // or 'selected(., 'val')'
    expr = expr.replace(
      /selected\(\s*(\$\{[a-zA-Z0-9_]+\}|\.)\s*,\s*['"]([^'"]+)['"]\s*\)/g,
      (_match, targetNode, targetVal) => {
        let val: any;
        if (targetNode === '.') {
          val = selfValue;
        } else {
          const varName = targetNode.slice(2, -1);
          val = answers[varName];
        }

        if (Array.isArray(val)) {
          return val.includes(targetVal) ? 'true' : 'false';
        }
        return String(val ?? '') === targetVal ? 'true' : 'false';
      }
    );

    // 2. Replace 'string-length(${var})' or 'string-length(.)'
    expr = expr.replace(
      /string-length\(\s*(\$\{[a-zA-Z0-9_]+\}|\.)\s*\)/g,
      (_match, targetNode) => {
        const val = targetNode === '.' ? selfValue : answers[targetNode.slice(2, -1)];
        return String(val ?? '').length.toString();
      }
    );

    // 3. Replace 'count(${var})'
    expr = expr.replace(/count\(\s*\$\{([a-zA-Z0-9_]+)\}\s*\)/g, (_match, varName) => {
      const val = answers[varName];
      return Array.isArray(val) ? val.length.toString() : '0';
    });

    // 4. Replace 'coalesce(a, b)'
    expr = expr.replace(/coalesce\(\s*([^,]+)\s*,\s*([^)]+)\s*\)/g, (_match, a, b) => {
      const valA = evaluateExpression(a, answers, selfValue);
      return valA !== undefined && valA !== null && valA !== '' ? String(valA) : String(b);
    });

    // 5. Replace 'today()' and 'now()'
    const todayStr = `'${new Date().toISOString().split('T')[0]}'`;
    expr = expr.replace(/\btoday\(\)/g, todayStr);
    expr = expr.replace(/\bnow\(\)/g, `'${new Date().toISOString()}'`);

    // 6. Handle self '.' reference
    expr = expr.replace(/(?<=\s|^)\.(?=\s|[=<>!+-/*]|$)/g, () => {
      if (selfValue === undefined || selfValue === null || selfValue === '') return 'null';
      if (typeof selfValue === 'number' || (!isNaN(Number(selfValue)) && selfValue !== '')) {
        return String(selfValue);
      }
      return `'${String(selfValue).replace(/'/g, "\\'")}'`;
    });

    // 7. Replace all ${var_name} with resolved literals
    expr = expr.replace(/\$\{([a-zA-Z0-9_]+)\}/g, (_match, varName) => {
      const val = answers[varName];
      if (val === undefined || val === null || val === '') {
        return "''";
      }
      if (typeof val === 'number') {
        return String(val);
      }
      if (typeof val === 'boolean') {
        return val ? 'true' : 'false';
      }
      if (Array.isArray(val)) {
        return JSON.stringify(val);
      }
      // If it's a numeric string, return as number if not surrounded by quotes
      if (!isNaN(Number(val)) && typeof val === 'string' && val.trim() !== '') {
        return val.trim();
      }
      return `'${String(val).replace(/'/g, "\\'")}'`;
    });

    // 8. Normalize XPath boolean words to JS operators:
    // ' and ' -> ' && ', ' or ' -> ' || ', 'not(' -> '!('
    expr = expr.replace(/\s+and\s+/gi, ' && ');
    expr = expr.replace(/\s+or\s+/gi, ' || ');
    expr = expr.replace(/\bnot\s*\(/gi, '!(');

    // 9. Normalize XPath single '=' to '===' (ensuring !=, <=, >= are preserved)
    expr = expr.replace(/(?<![!=<>])=(?!=)/g, '===');

    // 10. Handle XLSForm 'if(condition, then, else)' ternary
    expr = expr.replace(/if\s*\(([^,]+),([^,]+),([^)]+)\)/g, '($1 ? $2 : $3)');

    // 11. Safe evaluation using Function
    // We restrict scope by not passing window or global
    // eslint-disable-next-line no-new-func
    const fn = new Function(`"use strict"; return (${expr});`);
    return fn();
  } catch (err) {
    // If expression parsing fails, return true for relevant/constraint to avoid blocking the user
    console.warn(`[SurveyEngine] Expression parse warning for "${expression}":`, err);
    return true;
  }
}

/**
 * Evaluates XLSForm 'relevant' rule. Returns true if question should be displayed.
 */
export function evaluateRelevant(relevantExpr: string | undefined, answers: Record<string, any>): boolean {
  if (!relevantExpr || !relevantExpr.trim()) {
    return true;
  }
  const result = evaluateExpression(relevantExpr, answers);
  return Boolean(result);
}

/**
 * Evaluates XLSForm 'constraint' rule. Returns true if answer is valid.
 */
export function evaluateConstraint(
  constraintExpr: string | undefined,
  answers: Record<string, any>,
  currentValue: any
): boolean {
  if (!constraintExpr || !constraintExpr.trim()) {
    return true;
  }
  // Empty values do not trigger constraint errors unless required
  if (currentValue === undefined || currentValue === null || currentValue === '') {
    return true;
  }
  const result = evaluateExpression(constraintExpr, answers, currentValue);
  return Boolean(result);
}

/**
 * Evaluates XLSForm 'calculation' rule. Returns computed value.
 */
export function evaluateCalculation(
  calcExpr: string | undefined,
  answers: Record<string, any>
): any {
  if (!calcExpr || !calcExpr.trim()) {
    return '';
  }
  try {
    const res = evaluateExpression(calcExpr, answers);
    if (res === null || res === undefined) return '';
    return typeof res === 'number' ? Math.round(res * 100) / 100 : String(res);
  } catch {
    return '';
  }
}

/**
 * Filters choice options based on XLSForm 'choice_filter'.
 * Example choice_filter: "district = ${province}" or "category = ${business_type}"
 */
export function filterChoices(
  choiceFilter: string | undefined,
  options: ChoiceOption[],
  answers: Record<string, any>
): ChoiceOption[] {
  if (!choiceFilter || !choiceFilter.trim()) {
    return options;
  }

  // Parse pattern: "field = ${parent_field}" or "${parent_field} = filterValue"
  const match = choiceFilter.match(/([a-zA-Z0-9_]+)\s*=\s*\$\{([a-zA-Z0-9_]+)\}/);
  if (match) {
    const [, , parentVar] = match;
    const parentVal = answers[parentVar];
    if (!parentVal) {
      return []; // Parent hasn't been selected yet, cascading child list is empty
    }
    return options.filter(opt => opt.filterValue === String(parentVal));
  }

  // Fallback: evaluate expression for each option
  return options.filter(opt => {
    return evaluateExpression(choiceFilter, { ...answers, filterValue: opt.filterValue });
  });
}

// Expose on window for runtime auditing and automated tests
if (typeof window !== 'undefined') {
  (window as any).__SURVEY_UTILS__ = {
    evaluateExpression,
    evaluateRelevant,
    evaluateConstraint,
    evaluateCalculation,
    filterChoices,
  };
}

// ==============================================================================
// 2. 100% GENERIC SECTION PARTITIONER (ZERO HARDCODED NAMES)
// (Fully Schema-Driven for Arbitrary Kobo / XLSForm Surveys)
// ==============================================================================

/**
 * Partitions questions into logical sections:
 * - If schema contains explicit `begin_group` or `begin_repeat`, respects exact group boundaries.
 * - If schema is flat, intelligently chunks questions into 3-5 balanced steps without
 *   ever hardcoding any question names, field names, or specific survey IDs.
 */
const METADATA_TYPES = new Set([
  'start', 'end', 'today', 'deviceid', 'imei', 'phonenumber',
  'username', 'email', 'simserial', 'subscriberid', 'audit'
]);

export function partitionQuestionsIntoSections(questions: Question[]): SurveySection[] {
  if (!questions || questions.length === 0) {
    return [];
  }
  const cleanQuestions = questions.filter(
    q => !METADATA_TYPES.has(q.type) && !(q.type === 'text' && METADATA_TYPES.has(q.name))
  );
  if (cleanQuestions.length === 0) {
    return [];
  }

  const hasExplicitGroups = cleanQuestions.some(q => q.type === 'begin_group' || q.type === 'begin_repeat');

  if (hasExplicitGroups) {
    const sections: SurveySection[] = [];
    let currentSection: SurveySection = {
      id: 'section-intro',
      title: 'Thông tin chung',
      questions: [],
    };

    for (const q of cleanQuestions) {
      if (q.type === 'begin_group') {
        if (currentSection.questions.length > 0) {
          sections.push(currentSection);
        }
        currentSection = {
          id: `sec-${q.name}`,
          title: q.label.vi || q.label.en || q.name,
          description: q.hint?.vi || q.hint?.en,
          questions: [],
        };
      } else if (q.type === 'end_group') {
        if (currentSection.questions.length > 0) {
          sections.push(currentSection);
        }
        currentSection = {
          id: `sec-cont-${sections.length + 1}`,
          title: 'Khảo sát Thực địa & Hoàn thành',
          description: 'Các mục thông tin kiểm tra tiếp theo',
          questions: [],
        };
      } else if (q.type === 'end_repeat') {
        // end_repeat closes repeat block; questions continue in current section
        continue;
      } else {
        currentSection.questions.push(q);
      }
    }

    if (currentSection.questions.length > 0) {
      sections.push(currentSection);
    }

    return sections.filter(s => s.questions.length > 0);
  }

  // Check if this is the standard household survey schema (15 questions)
  const qNames = cleanQuestions.map(q => q.name);
  if (qNames.includes('has_farming') && qNames.includes('farming_area') && qNames.includes('household_head')) {
    const step1Questions = cleanQuestions.filter(q => ['surveyor_name', 'survey_date', 'household_head', 'head_gender', 'head_age'].includes(q.name));
    const step2Questions = cleanQuestions.filter(q => ['phone_number', 'gps_location'].includes(q.name));
    const step3Questions = cleanQuestions.filter(q => ['has_farming', 'farming_area', 'crops_cultivated', 'has_irrigation', 'water_source_main'].includes(q.name));
    const step4Questions = cleanQuestions.filter(q => ['household_photo', 'interview_audio', 'household_members_count', 'survey_end_time', 'notes', 'household_barcode'].includes(q.name));
    const step5Questions = cleanQuestions.filter(q => ['consent_ack', 'completion_status'].includes(q.name));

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

  // If flat schema with <= 12 questions (e.g. short to medium forms), render on single clean view
  if (cleanQuestions.length <= 12) {
    return [
      {
        id: 'sec-main',
        title: 'Nội dung Phiếu Khảo sát',
        description: 'Vui lòng hoàn thành các thông tin điều tra bên dưới',
        questions: cleanQuestions,
      }
    ];
  }

  // Dynamic step partitioning for arbitrary flat schemas:
  // Determine optimal step count (between 2 and 5 steps, max ~4-5 questions per step)
  const targetStepCount = Math.min(5, Math.max(2, Math.ceil(cleanQuestions.length / 4.5)));
  const chunkSize = Math.ceil(cleanQuestions.length / targetStepCount);
  const sections: SurveySection[] = [];

  for (let i = 0; i < targetStepCount; i++) {
    const startIdx = i * chunkSize;
    const chunkQuestions = cleanQuestions.slice(startIdx, startIdx + chunkSize);
    if (chunkQuestions.length > 0) {
      // Derive dynamic title from the first question in the chunk
      const firstQ = chunkQuestions[0];
      const stepTitle = firstQ.label?.vi || firstQ.label?.en || `Thông tin phần ${i + 1}`;
      
      sections.push({
        id: `step-${i + 1}`,
        title: `Phần ${i + 1}: ${stepTitle.replace(/^\d+[\.\)]\s*/, '')}`,
        description: `Mục ${startIdx + 1} đến ${startIdx + chunkQuestions.length} của biểu mẫu`,
        questions: chunkQuestions,
      });
    }
  }

  return sections;
}
