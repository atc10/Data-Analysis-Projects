USE BigFiveResearch;
GO

-- ============================================================
-- 1. Country-level trait averages
-- Export as: country_traits.csv
-- ============================================================

SELECT
    country_code,
    country_name,
    respondent_count,
    avg_extraversion,
    avg_emotional_stability,
    avg_agreeableness,
    avg_conscientiousness,
    avg_openness
FROM dbo.vwCountryTraitSummary
ORDER BY country_code;


-- ============================================================
-- 2. Country-level question averages
-- Export as: country_items.csv
-- ============================================================

SELECT
    country_code,
    country_name,
    question_code,
    trait_code,
    question_num,
    question_text,
    is_reverse,
    respondent_count,
    avg_scored_response
FROM dbo.vwCountryItemSummary
ORDER BY country_code, trait_code, question_num;


-- ============================================================
-- 3. Respondent-level personality scores
-- Export as: respondent_scores.csv
-- ============================================================

SELECT
    respondent_id,
    country_code,
    country_name,
    latitude,
    longitude,
    extraversion,
    emotional_stability,
    agreeableness,
    conscientiousness,
    openness
FROM dbo.vwRespondentAnalysis
ORDER BY respondent_id;
GO

-- ============================================================
-- 4. Complete cleaned respondent dataset
-- Export as: respondent_full.csv
-- ============================================================

SELECT
    r.*,
    c.country_name,
    s.extraversion,
    s.emotional_stability,
    s.agreeableness,
    s.conscientiousness,
    s.openness
FROM dbo.tblRespondent AS r
INNER JOIN dbo.tblRespondentScore AS s
    ON s.respondent_id = r.respondent_id
LEFT JOIN dbo.tblCountry AS c
    ON c.country_code = r.country_code
ORDER BY r.respondent_id;
GO

-- ============================================================
-- 5. Questionnaire reference and scoring definitions
-- Export as: question_reference.csv
-- ============================================================

SELECT
    question_code,
    trait_code,
    trait_name,
    question_num,
    question_text,
    is_reverse,
    display_order
FROM dbo.tblQuestion
ORDER BY display_order, question_code;
GO