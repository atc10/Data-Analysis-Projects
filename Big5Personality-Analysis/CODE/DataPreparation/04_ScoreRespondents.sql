USE BigFiveResearch;
GO

-- ============================================================
-- 1. Create respondent trait scoring table
-- ============================================================

IF OBJECT_ID('dbo.tblRespondentScore', 'U') IS NOT NULL
BEGIN
    DROP TABLE dbo.tblRespondentScore;
END;
GO

CREATE TABLE dbo.tblRespondentScore
(
    respondent_id bigint NOT NULL PRIMARY KEY,

    extraversion decimal(4,2) NOT NULL,
    emotional_stability decimal(4,2) NOT NULL,
    agreeableness decimal(4,2) NOT NULL,
    conscientiousness decimal(4,2) NOT NULL,
    openness decimal(4,2) NOT NULL,

    CONSTRAINT FK_RespondentScore_Respondent
        FOREIGN KEY (respondent_id)
        REFERENCES dbo.tblRespondent(respondent_id)
);
GO

-- ============================================================
-- 2. Calculate the five Big Five trait scores
-- ============================================================

;WITH RespondentAnswers AS
(
    SELECT
        r.respondent_id,
        a.question_code,
        a.raw_score
    FROM dbo.tblRespondent AS r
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
),
ScoredAnswers AS
(
    SELECT
        a.respondent_id,
        q.trait_code,
        CASE
            WHEN q.is_reverse = 1 THEN 6 - a.raw_score
            ELSE a.raw_score
        END AS scored_value
    FROM RespondentAnswers AS a
    INNER JOIN dbo.tblQuestion AS q
        ON q.question_code = a.question_code
),
TraitAverages AS
(
    SELECT
        respondent_id,
        trait_code,
        AVG(CAST(scored_value AS decimal(5,2))) AS trait_score
    FROM ScoredAnswers
    GROUP BY respondent_id, trait_code
)
INSERT INTO dbo.tblRespondentScore
(
    respondent_id,
    extraversion,
    emotional_stability,
    agreeableness,
    conscientiousness,
    openness
)
SELECT
    respondent_id,
    MAX(CASE WHEN trait_code = 'EXT' THEN trait_score END),
    MAX(CASE WHEN trait_code = 'EST' THEN trait_score END),
    MAX(CASE WHEN trait_code = 'AGR' THEN trait_score END),
    MAX(CASE WHEN trait_code = 'CSN' THEN trait_score END),
    MAX(CASE WHEN trait_code = 'OPN' THEN trait_score END)
FROM TraitAverages
GROUP BY respondent_id;
GO

-- ============================================================
-- 3. Validate respondent trait scores
-- ============================================================

-- Confirm every cleaned respondent has a score record.
SELECT
    (SELECT COUNT_BIG(*) FROM dbo.tblRespondent)
        AS [TotalCleanedRespondents],
    COUNT_BIG(*) AS [TotalScoredRespondents],
    COUNT_BIG(DISTINCT respondent_id)
        AS [UniqueScoredRespondents]
FROM dbo.tblRespondentScore;


-- Validate all five trait scores.
SELECT
    v.trait_code,
    COUNT_BIG(*) AS [ScoreCount],
    MIN(v.trait_score) AS [MinimumScore],
    MAX(v.trait_score) AS [MaximumScore],
    AVG(CAST(v.trait_score AS decimal(10,4)))
        AS [AverageScore],
    SUM(CASE
        WHEN v.trait_score NOT BETWEEN 1.00 AND 5.00
        THEN 1 ELSE 0
    END) AS [InvalidScoreCount]
FROM dbo.tblRespondentScore AS s
CROSS APPLY
(
    VALUES
        ('EXT', s.extraversion),
        ('EST', s.emotional_stability),
        ('AGR', s.agreeableness),
        ('CSN', s.conscientiousness),
        ('OPN', s.openness)
) AS v(trait_code, trait_score)
GROUP BY v.trait_code
ORDER BY v.trait_code;


-- Confirm scoring reference contains exactly 10 questions
-- for each of the five traits.
SELECT
    trait_code,
    COUNT(*) AS [QuestionCount],
    SUM(CASE WHEN is_reverse = 1 THEN 1 ELSE 0 END)
        AS [ReverseScoredQuestions]
FROM dbo.tblQuestion
GROUP BY trait_code
ORDER BY trait_code;
GO

--Expected Results
--Total cleaned respondents	874,434
--Total scored respondents	874,434
--Unique scored respondents	874,434
--Score count per trait	874,434
--Minimum and maximum scores	Between 1.00 and 5.00
--Invalid score count	0 for all five traits
--Questions per trait	10