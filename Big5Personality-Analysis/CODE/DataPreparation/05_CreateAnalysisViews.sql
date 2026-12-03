USE BigFiveResearch;
GO

-- ============================================================
-- 1. Country-level Big Five trait summary
-- ============================================================

CREATE OR ALTER VIEW dbo.vwCountryTraitSummary
AS
SELECT
    c.country_code,
    c.country_name,

    COUNT_BIG(*) AS respondent_count,

    CAST(AVG(s.extraversion)
        AS decimal(5,3)) AS avg_extraversion,

    CAST(AVG(s.emotional_stability)
        AS decimal(5,3)) AS avg_emotional_stability,

    CAST(AVG(s.agreeableness)
        AS decimal(5,3)) AS avg_agreeableness,

    CAST(AVG(s.conscientiousness)
        AS decimal(5,3)) AS avg_conscientiousness,

    CAST(AVG(s.openness)
        AS decimal(5,3)) AS avg_openness

FROM dbo.tblRespondent AS r

INNER JOIN dbo.tblRespondentScore AS s
    ON s.respondent_id = r.respondent_id

INNER JOIN dbo.tblCountry AS c
    ON c.country_code = r.country_code

GROUP BY
    c.country_code,
    c.country_name;
GO

-- ============================================================
-- 2. Country-level questionnaire item summary
-- ============================================================

CREATE OR ALTER VIEW dbo.vwCountryItemSummary
AS
SELECT
    c.country_code,
    c.country_name,
    q.question_code,
    q.trait_code,
    q.question_num,
    q.question_text,
    q.is_reverse,

    COUNT_BIG(*) AS respondent_count,

    CAST(AVG(CAST(
        CASE
            WHEN q.is_reverse = 1 THEN 6 - a.raw_score
            ELSE a.raw_score
        END
        AS decimal(10,4)
    )) AS decimal(5,3)) AS avg_scored_response

FROM dbo.tblRespondent AS r

INNER JOIN dbo.tblCountry AS c
    ON c.country_code = r.country_code

CROSS APPLY
(
    VALUES
        ('EXT1', r.EXT1), ('EXT2', r.EXT2),
        ('EXT3', r.EXT3), ('EXT4', r.EXT4),
        ('EXT5', r.EXT5), ('EXT6', r.EXT6),
        ('EXT7', r.EXT7), ('EXT8', r.EXT8),
        ('EXT9', r.EXT9), ('EXT10', r.EXT10),

        ('EST1', r.EST1), ('EST2', r.EST2),
        ('EST3', r.EST3), ('EST4', r.EST4),
        ('EST5', r.EST5), ('EST6', r.EST6),
        ('EST7', r.EST7), ('EST8', r.EST8),
        ('EST9', r.EST9), ('EST10', r.EST10),

        ('AGR1', r.AGR1), ('AGR2', r.AGR2),
        ('AGR3', r.AGR3), ('AGR4', r.AGR4),
        ('AGR5', r.AGR5), ('AGR6', r.AGR6),
        ('AGR7', r.AGR7), ('AGR8', r.AGR8),
        ('AGR9', r.AGR9), ('AGR10', r.AGR10),

        ('CSN1', r.CSN1), ('CSN2', r.CSN2),
        ('CSN3', r.CSN3), ('CSN4', r.CSN4),
        ('CSN5', r.CSN5), ('CSN6', r.CSN6),
        ('CSN7', r.CSN7), ('CSN8', r.CSN8),
        ('CSN9', r.CSN9), ('CSN10', r.CSN10),

        ('OPN1', r.OPN1), ('OPN2', r.OPN2),
        ('OPN3', r.OPN3), ('OPN4', r.OPN4),
        ('OPN5', r.OPN5), ('OPN6', r.OPN6),
        ('OPN7', r.OPN7), ('OPN8', r.OPN8),
        ('OPN9', r.OPN9), ('OPN10', r.OPN10)
) AS a(question_code, raw_score)

INNER JOIN dbo.tblQuestion AS q
    ON q.question_code = a.question_code

GROUP BY
    c.country_code,
    c.country_name,
    q.question_code,
    q.trait_code,
    q.question_num,
    q.question_text,
    q.is_reverse;
GO

-- ============================================================
-- 3. Respondent-level Big Five analysis dataset
-- ============================================================

CREATE OR ALTER VIEW dbo.vwRespondentAnalysis
AS
SELECT
    r.respondent_id,
    r.country_code,
    c.country_name,
    r.latitude,
    r.longitude,

    s.extraversion,
    s.emotional_stability,
    s.agreeableness,
    s.conscientiousness,
    s.openness

FROM dbo.tblRespondent AS r

INNER JOIN dbo.tblRespondentScore AS s
    ON s.respondent_id = r.respondent_id

LEFT JOIN dbo.tblCountry AS c
    ON c.country_code = r.country_code;
GO