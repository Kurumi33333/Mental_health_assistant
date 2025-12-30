# 心理自测量表数据库设计文档

## 一、数据库表结构

### 1. assessment_templates（量表模板表）

存储所有心理评估量表的基本信息和评分规则。

| 字段名 | 类型 | 约束 | 说明 |
|-------|------|------|------|
| id | INTEGER | PRIMARY KEY, AUTOINCREMENT | 主键 |
| name | VARCHAR(255) | NOT NULL | 量表名称（如"PHQ-9抑郁量表"） |
| description | TEXT | NULL | 量表描述 |
| category | VARCHAR(50) | NULL | 分类（depression/anxiety/stress等） |
| total_questions | INTEGER | NOT NULL | 总题数 |
| scoring_rules | TEXT | NULL | 评分规则（JSON格式） |
| interpretation_rules | TEXT | NULL | 结果解释（JSON格式） |
| is_active | BOOLEAN | NOT NULL, DEFAULT TRUE | 是否启用 |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW | 创建时间 |

**索引：**
- PRIMARY KEY: id
- INDEX: category

---

### 2. assessment_questions（量表题目表）

存储量表的具体题目和选项。

| 字段名 | 类型 | 约束 | 说明 |
|-------|------|------|------|
| id | INTEGER | PRIMARY KEY, AUTOINCREMENT | 主键 |
| template_id | INTEGER | NOT NULL, FOREIGN KEY | 所属量表模板ID |
| question_number | INTEGER | NOT NULL | 题目序号（1, 2, 3...） |
| question_text | TEXT | NOT NULL | 题目内容 |
| options | TEXT | NOT NULL | 选项（JSON数组格式） |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW | 创建时间 |

**外键关系：**
- template_id → assessment_templates(id) ON DELETE CASCADE

**索引：**
- PRIMARY KEY: id
- INDEX: template_id

**选项格式示例：**
```json
[
  {"value": 0, "label": "完全不会"},
  {"value": 1, "label": "好几天"},
  {"value": 2, "label": "一半以上的时间"},
  {"value": 3, "label": "几乎每天"}
]
```

---

### 3. assessment_results（用户测评结果表）

存储用户的测评记录和结果。

| 字段名 | 类型 | 约束 | 说明 |
|-------|------|------|------|
| id | INTEGER | PRIMARY KEY, AUTOINCREMENT | 主键 |
| user_id | INTEGER | NOT NULL, FOREIGN KEY | 用户ID |
| template_id | INTEGER | NOT NULL, FOREIGN KEY | 量表模板ID |
| answers | TEXT | NOT NULL | 用户答案（JSON格式） |
| total_score | INTEGER | NOT NULL | 总分 |
| result_level | VARCHAR(50) | NULL | 结果等级（轻度/中度/重度等） |
| interpretation | TEXT | NULL | 结果解释 |
| completed_at | TIMESTAMP | NOT NULL, DEFAULT NOW | 完成时间 |

**外键关系：**
- user_id → users(id) ON DELETE CASCADE
- template_id → assessment_templates(id)

**索引：**
- PRIMARY KEY: id
- INDEX: user_id, template_id, completed_at

**答案格式示例：**
```json
[
  {"question_id": 1, "question_number": 1, "answer_value": 2},
  {"question_id": 2, "question_number": 2, "answer_value": 1},
  ...
]
```

---

## 二、数据库关系图

```
users (用户表)
  │
  └─── assessment_results (1:N) ─── 用户可以有多个测评记录
                                  │
                                  └─── assessment_templates (N:1)
                                            │
                                            └─── assessment_questions (1:N)
```

---

## 三、预置量表数据

### 1. PHQ-9 抑郁症筛查量表

**基本信息：**
- 名称：PHQ-9 抑郁症筛查量表
- 分类：depression
- 题数：9题
- 评分范围：0-27分

**评分等级：**
| 分数范围 | 等级 | 描述 |
|---------|------|------|
| 0-4 | 无抑郁或极轻微 | minimal |
| 5-9 | 轻度抑郁 | mild |
| 10-14 | 中度抑郁 | moderate |
| 15-19 | 中重度抑郁 | moderately_severe |
| 20-27 | 重度抑郁 | severe |

**题目列表：**
1. 做事时提不起劲或没有兴趣
2. 感到心情低落、沮丧或绝望
3. 入睡困难、睡不安稳或睡眠过多
4. 感到疲倦或没有活力
5. 食欲不振或吃太多
6. 觉得自己很糟糕，或觉得自己很失败，让自己或家人失望
7. 对事物专注有困难，例如看报纸或看电视时
8. 动作或说话速度缓慢到别人已经察觉；或正好相反——烦躁或坐立不安、动来动去的情况更胜于平常
9. 有不如死掉或用某种方式伤害自己的念头

---

### 2. GAD-7 焦虑自评量表

**基本信息：**
- 名称：GAD-7 焦虑自评量表
- 分类：anxiety
- 题数：7题
- 评分范围：0-21分

**评分等级：**
| 分数范围 | 等级 | 描述 |
|---------|------|------|
| 0-4 | 无焦虑或极轻微 | minimal |
| 5-9 | 轻度焦虑 | mild |
| 10-14 | 中度焦虑 | moderate |
| 15-21 | 重度焦虑 | severe |

**题目列表：**
1. 感觉紧张、焦虑或急切
2. 无法停止或控制担忧
3. 对各种各样的事情担忧过多
4. 很难放松下来
5. 由于不安而无法静坐
6. 变得容易烦恼或易怒
7. 感到似乎将有可怕的事情发生而害怕

---

## 四、使用说明

### 初始化数据库

运行初始化脚本创建表和导入量表数据：

```bash
cd backend
python init_assessment_data.py
```

或使用虚拟环境：

```bash
..\.venv\Scripts\python.exe init_assessment_data.py
```

### 查看数据库

```bash
sqlite3 app.db
```

```sql
-- 查看所有量表
SELECT * FROM assessment_templates;

-- 查看PHQ-9的题目
SELECT * FROM assessment_questions WHERE template_id = 1;

-- 查看用户测评记录
SELECT * FROM assessment_results;
```

---

## 五、JSON 数据结构说明

### scoring_rules（评分规则）

```json
{
  "min_score": 0,
  "max_score": 27,
  "levels": [
    {
      "range": [0, 4],
      "level": "无抑郁或极轻微",
      "severity": "minimal"
    },
    ...
  ]
}
```

### interpretation_rules（结果解释规则）

```json
{
  "minimal": {
    "description": "您目前没有明显的抑郁症状...",
    "recommendations": [
      "保持规律的作息和健康的生活方式",
      ...
    ]
  },
  ...
}
```

---

## 六、注意事项

1. **版权说明**：PHQ-9 和 GAD-7 是公开的标准化量表，可用于非商业用途
2. **数据安全**：用户测评结果包含敏感信息，需严格保护隐私
3. **专业提示**：测评结果仅供参考，不能替代专业诊断
4. **危机干预**：如检测到严重症状，应提供心理援助热线信息

---

## 七、扩展建议

未来可添加的量表：
- PSS-10（压力知觉量表）
- SDS（抑郁自评量表）
- SAS（焦虑自评量表）
- PSQI（匹兹堡睡眠质量指数）
- SCL-90（症状自评量表）
