/*
    03_CleanRespondents.sql

    Purpose: Create the full cleaned respondent dataset.

    Source: dbo.tblBigFiveRaw

    Rules:
        - Retain questionnaires with all 50 responses in [1,5].
        - Preserve raw questionnaire answers (not reverse-scored).
        - Convert invalid response times to NULL.
        - Standardize country codes against tblCountry.
        - Retain respondents without recognized countries.
*/

USE BigFiveResearch;
GO

-- ============================================================
-- 1. Create cleaned respondent table
-- ============================================================

IF OBJECT_ID('dbo.tblRespondent', 'U') IS NOT NULL
BEGIN
    DROP TABLE dbo.tblRespondent;
END;
GO

CREATE TABLE dbo.tblRespondent
    (
        respondent_id bigint IDENTITY(1,1) NOT NULL
            CONSTRAINT PK_tblRespondent PRIMARY KEY,

        country_code varchar(2) NULL,
        latitude decimal(9,4) NULL,
        longitude decimal(9,4) NULL,

        dateload datetime2 NULL,
        screenw int NULL,
        screenh int NULL,
        introelapse bigint NULL,
        testelapse bigint NULL,
        endelapse bigint NULL,
        IPC int NULL,

        EXT1 tinyint NOT NULL,
        EXT2 tinyint NOT NULL,
        EXT3 tinyint NOT NULL,
        EXT4 tinyint NOT NULL,
        EXT5 tinyint NOT NULL,
        EXT6 tinyint NOT NULL,
        EXT7 tinyint NOT NULL,
        EXT8 tinyint NOT NULL,
        EXT9 tinyint NOT NULL,
        EXT10 tinyint NOT NULL,

        EST1 tinyint NOT NULL,
        EST2 tinyint NOT NULL,
        EST3 tinyint NOT NULL,
        EST4 tinyint NOT NULL,
        EST5 tinyint NOT NULL,
        EST6 tinyint NOT NULL,
        EST7 tinyint NOT NULL,
        EST8 tinyint NOT NULL,
        EST9 tinyint NOT NULL,
        EST10 tinyint NOT NULL,

        AGR1 tinyint NOT NULL,
        AGR2 tinyint NOT NULL,
        AGR3 tinyint NOT NULL,
        AGR4 tinyint NOT NULL,
        AGR5 tinyint NOT NULL,
        AGR6 tinyint NOT NULL,
        AGR7 tinyint NOT NULL,
        AGR8 tinyint NOT NULL,
        AGR9 tinyint NOT NULL,
        AGR10 tinyint NOT NULL,

        CSN1 tinyint NOT NULL,
        CSN2 tinyint NOT NULL,
        CSN3 tinyint NOT NULL,
        CSN4 tinyint NOT NULL,
        CSN5 tinyint NOT NULL,
        CSN6 tinyint NOT NULL,
        CSN7 tinyint NOT NULL,
        CSN8 tinyint NOT NULL,
        CSN9 tinyint NOT NULL,
        CSN10 tinyint NOT NULL,

        OPN1 tinyint NOT NULL,
        OPN2 tinyint NOT NULL,
        OPN3 tinyint NOT NULL,
        OPN4 tinyint NOT NULL,
        OPN5 tinyint NOT NULL,
        OPN6 tinyint NOT NULL,
        OPN7 tinyint NOT NULL,
        OPN8 tinyint NOT NULL,
        OPN9 tinyint NOT NULL,
        OPN10 tinyint NOT NULL,

        -- Extraversion response times
        EXT1_E bigint NULL,
        EXT2_E bigint NULL,
        EXT3_E bigint NULL,
        EXT4_E bigint NULL,
        EXT5_E bigint NULL,
        EXT6_E bigint NULL,
        EXT7_E bigint NULL,
        EXT8_E bigint NULL,
        EXT9_E bigint NULL,
        EXT10_E bigint NULL,

        -- Emotional Stability response times
        EST1_E bigint NULL,
        EST2_E bigint NULL,
        EST3_E bigint NULL,
        EST4_E bigint NULL,
        EST5_E bigint NULL,
        EST6_E bigint NULL,
        EST7_E bigint NULL,
        EST8_E bigint NULL,
        EST9_E bigint NULL,
        EST10_E bigint NULL,

        -- Agreeableness response times
        AGR1_E bigint NULL,
        AGR2_E bigint NULL,
        AGR3_E bigint NULL,
        AGR4_E bigint NULL,
        AGR5_E bigint NULL,
        AGR6_E bigint NULL,
        AGR7_E bigint NULL,
        AGR8_E bigint NULL,
        AGR9_E bigint NULL,
        AGR10_E bigint NULL,

        -- Conscientiousness response times
        CSN1_E bigint NULL,
        CSN2_E bigint NULL,
        CSN3_E bigint NULL,
        CSN4_E bigint NULL,
        CSN5_E bigint NULL,
        CSN6_E bigint NULL,
        CSN7_E bigint NULL,
        CSN8_E bigint NULL,
        CSN9_E bigint NULL,
        CSN10_E bigint NULL,

        -- Openness response times
        OPN1_E bigint NULL,
        OPN2_E bigint NULL,
        OPN3_E bigint NULL,
        OPN4_E bigint NULL,
        OPN5_E bigint NULL,
        OPN6_E bigint NULL,
        OPN7_E bigint NULL,
        OPN8_E bigint NULL,
        OPN9_E bigint NULL,
        OPN10_E bigint NULL
    );
GO

-- ============================================================
-- 2. Identify valid questionnaires
-- ============================================================

IF OBJECT_ID('tempdb..#ValidRespondents') IS NOT NULL
    DROP TABLE #ValidRespondents;

SELECT r.*
INTO #ValidRespondents
FROM dbo.tblBigFiveRaw AS r
CROSS APPLY
(
    SELECT COUNT(*) AS ValidAnswerCount
    FROM (VALUES
        (TRY_CONVERT(int, r.EXT1)), (TRY_CONVERT(int, r.EXT2)),
        (TRY_CONVERT(int, r.EXT3)), (TRY_CONVERT(int, r.EXT4)),
        (TRY_CONVERT(int, r.EXT5)), (TRY_CONVERT(int, r.EXT6)),
        (TRY_CONVERT(int, r.EXT7)), (TRY_CONVERT(int, r.EXT8)),
        (TRY_CONVERT(int, r.EXT9)), (TRY_CONVERT(int, r.EXT10)),

        (TRY_CONVERT(int, r.EST1)), (TRY_CONVERT(int, r.EST2)),
        (TRY_CONVERT(int, r.EST3)), (TRY_CONVERT(int, r.EST4)),
        (TRY_CONVERT(int, r.EST5)), (TRY_CONVERT(int, r.EST6)),
        (TRY_CONVERT(int, r.EST7)), (TRY_CONVERT(int, r.EST8)),
        (TRY_CONVERT(int, r.EST9)), (TRY_CONVERT(int, r.EST10)),

        (TRY_CONVERT(int, r.AGR1)), (TRY_CONVERT(int, r.AGR2)),
        (TRY_CONVERT(int, r.AGR3)), (TRY_CONVERT(int, r.AGR4)),
        (TRY_CONVERT(int, r.AGR5)), (TRY_CONVERT(int, r.AGR6)),
        (TRY_CONVERT(int, r.AGR7)), (TRY_CONVERT(int, r.AGR8)),
        (TRY_CONVERT(int, r.AGR9)), (TRY_CONVERT(int, r.AGR10)),

        (TRY_CONVERT(int, r.CSN1)), (TRY_CONVERT(int, r.CSN2)),
        (TRY_CONVERT(int, r.CSN3)), (TRY_CONVERT(int, r.CSN4)),
        (TRY_CONVERT(int, r.CSN5)), (TRY_CONVERT(int, r.CSN6)),
        (TRY_CONVERT(int, r.CSN7)), (TRY_CONVERT(int, r.CSN8)),
        (TRY_CONVERT(int, r.CSN9)), (TRY_CONVERT(int, r.CSN10)),

        (TRY_CONVERT(int, r.OPN1)), (TRY_CONVERT(int, r.OPN2)),
        (TRY_CONVERT(int, r.OPN3)), (TRY_CONVERT(int, r.OPN4)),
        (TRY_CONVERT(int, r.OPN5)), (TRY_CONVERT(int, r.OPN6)),
        (TRY_CONVERT(int, r.OPN7)), (TRY_CONVERT(int, r.OPN8)),
        (TRY_CONVERT(int, r.OPN9)), (TRY_CONVERT(int, r.OPN10))
    ) AS answers(score)
    WHERE score BETWEEN 1 AND 5
) AS validation
WHERE validation.ValidAnswerCount = 50;

-- Verify the expected number of valid questionnaires.
SELECT COUNT_BIG(*) AS [ValidQuestionnaireCount]
FROM #ValidRespondents;

  -- ============================================================  
  -- 3. Populate cleaned respondent table  
  -- ============================================================    
  INSERT INTO dbo.tblRespondent  (      
  country_code,      
  latitude,      
  longitude,      
  dateload,      
  screenw,      
  screenh,      
  introelapse,      
  testelapse,      
  endelapse,      
  IPC,      
  [EXT1],      
  [EXT2],      
  [EXT3],      
  [EXT4],      
  [EXT5],      
  [EXT6],      
  [EXT7],      
  [EXT8],      
  [EXT9],      
  [EXT10],      
  [EST1],      
  [EST2],      
  [EST3],      
  [EST4],      
  [EST5],      
  [EST6],      
  [EST7],      
  [EST8],      
  [EST9],      
  [EST10],      
  [AGR1],      
  [AGR2],      
  [AGR3],      
  [AGR4],      
  [AGR5],      
  [AGR6],      
  [AGR7],      
  [AGR8],      
  [AGR9],      
  [AGR10],      
  [CSN1],      
  [CSN2],     
  [CSN3],     
  [CSN4],     
  [CSN5],     
  [CSN6],     
  [CSN7],     
  [CSN8],     
  [CSN9],     
  [CSN10],    
  [OPN1],     
  [OPN2],     
  [OPN3],     
  [OPN4],     
  [OPN5],
  [OPN6],      
  [OPN7],      
  [OPN8],      
  [OPN9],      
  [OPN10],      
  [EXT1_E],      
  [EXT2_E],      
  [EXT3_E],      
  [EXT4_E],      
  [EXT5_E],      
  [EXT6_E],      
  [EXT7_E],      
  [EXT8_E],      
  [EXT9_E],      
  [EXT10_E],      
  [EST1_E],      
  [EST2_E],      
  [EST3_E],      
  [EST4_E],      
  [EST5_E],      
  [EST6_E],      
  [EST7_E],      
  [EST8_E],      
  [EST9_E],      
  [EST10_E],     
  [AGR1_E],    
  [AGR2_E], 
  [AGR3_E],
  [AGR4_E], 
  [AGR5_E],
  [AGR6_E],
  [AGR7_E],
  [AGR8_E],
  [AGR9_E],  
  [AGR10_E], 
  [CSN1_E],  
  [CSN2_E],  
  [CSN3_E],  
  [CSN4_E],  
  [CSN5_E],  
  [CSN6_E],  
  [CSN7_E],  
  [CSN8_E],    
  [CSN9_E],   
  [CSN10_E],  
  [OPN1_E],   
  [OPN2_E],   
  [OPN3_E],   
  [OPN4_E],   
  [OPN5_E],   
  [OPN6_E],   
  [OPN7_E],   
  [OPN8_E],   
  [OPN9_E],   
  [OPN10_E] 
  )  
  SELECT    
  c.country_code,  
  CASE WHEN TRY_CONVERT(decimal(9,4), r.lat_appx_lots_of_err)  
  BETWEEN -90 AND 90      
  THEN TRY_CONVERT(decimal(9,4), r.lat_appx_lots_of_err)   
  ELSE NULL END,  
  CASE WHEN TRY_CONVERT(decimal(9,4), r.long_appx_lots_of_err)    
  BETWEEN -180 AND 180  
  THEN TRY_CONVERT(decimal(9,4), r.long_appx_lots_of_err)    
  ELSE NULL END,   
  r.dateload,   
  CASE WHEN TRY_CONVERT(int, r.screenw) > 0     
  THEN TRY_CONVERT(int, r.screenw) END,   
  CASE WHEN TRY_CONVERT(int, r.screenh) > 0   
  THEN TRY_CONVERT(int, r.screenh) END,   
  CASE WHEN TRY_CONVERT(bigint, r.introelapse) >= 0   
  THEN TRY_CONVERT(bigint, r.introelapse) END,  
  CASE WHEN TRY_CONVERT(bigint, r.testelapse) >= 0   
  THEN TRY_CONVERT(bigint, r.testelapse) END,  
  CASE WHEN TRY_CONVERT(bigint, r.endelapse) >= 0    
  THEN TRY_CONVERT(bigint, r.endelapse) END, 
  TRY_CONVERT(int, r.IPC),  
  CONVERT(tinyint, r.[EXT1]), 
  CONVERT(tinyint, r.[EXT2]), 
  CONVERT(tinyint, r.[EXT3]), 
  CONVERT(tinyint, r.[EXT4]), 
  CONVERT(tinyint, r.[EXT5]), 
  CONVERT(tinyint, r.[EXT6]), 
  CONVERT(tinyint, r.[EXT7]), 
  CONVERT(tinyint, r.[EXT8]), 
  CONVERT(tinyint, r.[EXT9]), 
  CONVERT(tinyint, r.[EXT10]),  
  CONVERT(tinyint, r.[EST1]),   
  CONVERT(tinyint, r.[EST2]),   
  CONVERT(tinyint, r.[EST3]),   
  CONVERT(tinyint, r.[EST4]),   
  CONVERT(tinyint, r.[EST5]),   
  CONVERT(tinyint, r.[EST6]),   
  CONVERT(tinyint, r.[EST7]),   
  CONVERT(tinyint, r.[EST8]),   
  CONVERT(tinyint, r.[EST9]),   
  CONVERT(tinyint, r.[EST10]),  
  CONVERT(tinyint, r.[AGR1]),   
  CONVERT(tinyint, r.[AGR2]),   
  CONVERT(tinyint, r.[AGR3]),   
  CONVERT(tinyint, r.[AGR4]),   
  CONVERT(tinyint, r.[AGR5]),   
  CONVERT(tinyint, r.[AGR6]),   
  CONVERT(tinyint, r.[AGR7]),   
  CONVERT(tinyint, r.[AGR8]),   
  CONVERT(tinyint, r.[AGR9]),   
  CONVERT(tinyint, r.[AGR10]),  
  CONVERT(tinyint, r.[CSN1]),   
  CONVERT(tinyint, r.[CSN2]),   
  CONVERT(tinyint, r.[CSN3]),   
  CONVERT(tinyint, r.[CSN4]),   
  CONVERT(tinyint, r.[CSN5]),   
  CONVERT(tinyint, r.[CSN6]),   
  CONVERT(tinyint, r.[CSN7]),   
  CONVERT(tinyint, r.[CSN8]),   
  CONVERT(tinyint, r.[CSN9]),   
  CONVERT(tinyint, r.[CSN10]),   
  CONVERT(tinyint, r.[OPN1]),   
  CONVERT(tinyint, r.[OPN2]),   
  CONVERT(tinyint, r.[OPN3]),   
  CONVERT(tinyint, r.[OPN4]),   
  CONVERT(tinyint, r.[OPN5]),   
  CONVERT(tinyint, r.[OPN6]),   
  CONVERT(tinyint, r.[OPN7]),    
  CONVERT(tinyint, r.[OPN8]),    
  CONVERT(tinyint, r.[OPN9]),    
  CONVERT(tinyint, r.[OPN10]),   
  CASE WHEN TRY_CONVERT(bigint, r.[EXT1_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EXT1_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EXT2_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EXT2_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EXT3_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EXT3_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EXT4_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EXT4_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EXT5_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EXT5_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EXT6_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EXT6_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EXT7_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EXT7_E]) ELSE NULL END,  
  CASE WHEN TRY_CONVERT(bigint, r.[EXT8_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EXT8_E]) ELSE NULL END,  
  CASE WHEN TRY_CONVERT(bigint, r.[EXT9_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EXT9_E]) ELSE NULL END,  
  CASE WHEN TRY_CONVERT(bigint, r.[EXT10_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EXT10_E]) ELSE NULL END, 
  CASE WHEN TRY_CONVERT(bigint, r.[EST1_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EST1_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EST2_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EST2_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EST3_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EST3_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EST4_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EST4_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EST5_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EST5_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EST6_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EST6_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EST7_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EST7_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EST8_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EST8_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EST9_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EST9_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[EST10_E]) >= 0 THEN TRY_CONVERT(bigint, r.[EST10_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[AGR1_E]) >= 0 THEN TRY_CONVERT(bigint, r.[AGR1_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[AGR2_E]) >= 0 THEN TRY_CONVERT(bigint, r.[AGR2_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[AGR3_E]) >= 0 THEN TRY_CONVERT(bigint, r.[AGR3_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[AGR4_E]) >= 0 THEN TRY_CONVERT(bigint, r.[AGR4_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[AGR5_E]) >= 0 THEN TRY_CONVERT(bigint, r.[AGR5_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[AGR6_E]) >= 0 THEN TRY_CONVERT(bigint, r.[AGR6_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[AGR7_E]) >= 0 THEN TRY_CONVERT(bigint, r.[AGR7_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[AGR8_E]) >= 0 THEN TRY_CONVERT(bigint, r.[AGR8_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[AGR9_E]) >= 0 THEN TRY_CONVERT(bigint, r.[AGR9_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[AGR10_E]) >= 0 THEN TRY_CONVERT(bigint, r.[AGR10_E]) ELSE NULL END, 
  CASE WHEN TRY_CONVERT(bigint, r.[CSN1_E]) >= 0 THEN TRY_CONVERT(bigint, r.[CSN1_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[CSN2_E]) >= 0 THEN TRY_CONVERT(bigint, r.[CSN2_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[CSN3_E]) >= 0 THEN TRY_CONVERT(bigint, r.[CSN3_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[CSN4_E]) >= 0 THEN TRY_CONVERT(bigint, r.[CSN4_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[CSN5_E]) >= 0 THEN TRY_CONVERT(bigint, r.[CSN5_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[CSN6_E]) >= 0 THEN TRY_CONVERT(bigint, r.[CSN6_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[CSN7_E]) >= 0 THEN TRY_CONVERT(bigint, r.[CSN7_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[CSN8_E]) >= 0 THEN TRY_CONVERT(bigint, r.[CSN8_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[CSN9_E]) >= 0 THEN TRY_CONVERT(bigint, r.[CSN9_E]) ELSE NULL END,   
  CASE WHEN TRY_CONVERT(bigint, r.[CSN10_E]) >= 0 THEN TRY_CONVERT(bigint, r.[CSN10_E]) ELSE NULL END,  
  CASE WHEN TRY_CONVERT(bigint, r.[OPN1_E]) >= 0 THEN TRY_CONVERT(bigint, r.[OPN1_E]) ELSE NULL END,    
  CASE WHEN TRY_CONVERT(bigint, r.[OPN2_E]) >= 0 THEN TRY_CONVERT(bigint, r.[OPN2_E]) ELSE NULL END,    
  CASE WHEN TRY_CONVERT(bigint, r.[OPN3_E]) >= 0 THEN TRY_CONVERT(bigint, r.[OPN3_E]) ELSE NULL END,    
  CASE WHEN TRY_CONVERT(bigint, r.[OPN4_E]) >= 0 THEN TRY_CONVERT(bigint, r.[OPN4_E]) ELSE NULL END,    
  CASE WHEN TRY_CONVERT(bigint, r.[OPN5_E]) >= 0 THEN TRY_CONVERT(bigint, r.[OPN5_E]) ELSE NULL END,    
  CASE WHEN TRY_CONVERT(bigint, r.[OPN6_E]) >= 0 THEN TRY_CONVERT(bigint, r.[OPN6_E]) ELSE NULL END,    
  CASE WHEN TRY_CONVERT(bigint, r.[OPN7_E]) >= 0 THEN TRY_CONVERT(bigint, r.[OPN7_E]) ELSE NULL END,    
  CASE WHEN TRY_CONVERT(bigint, r.[OPN8_E]) >= 0 THEN TRY_CONVERT(bigint, r.[OPN8_E]) ELSE NULL END,    
  CASE WHEN TRY_CONVERT(bigint, r.[OPN9_E]) >= 0 THEN TRY_CONVERT(bigint, r.[OPN9_E]) ELSE NULL END,    
  CASE WHEN TRY_CONVERT(bigint, r.[OPN10_E]) >= 0 THEN TRY_CONVERT(bigint, r.[OPN10_E]) ELSE NULL END  
  FROM #ValidRespondents AS r  LEFT JOIN dbo.tblCountry AS c      ON UPPER(LTRIM(RTRIM(r.country))) = c.country_code;  


-- ============================================================
-- 4. Validate cleaned respondent data
-- ============================================================

SELECT
    COUNT_BIG(*) AS [TotalCleanedRespondents],
    COUNT_BIG(country_code) AS [RespondentsWithCountry],
    COUNT_BIG(*) - COUNT_BIG(country_code)
        AS [RespondentsWithoutCountry]
FROM dbo.tblRespondent;

-- Verify that all questionnaire answers are in the valid range.
SELECT
    v.QuestionCode,
    MIN(v.Score) AS [MinimumScore],
    MAX(v.Score) AS [MaximumScore],
    COUNT_BIG(*) AS [ResponseCount],
    SUM(CASE
        WHEN v.Score NOT BETWEEN 1 AND 5
        THEN 1 ELSE 0
    END) AS [InvalidCount]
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
) AS v(QuestionCode, Score)
GROUP BY v.QuestionCode
ORDER BY v.QuestionCode;

-- Check whether any geographic coordinates are partially populated.
SELECT
    COUNT_BIG(*) AS [IncompleteCoordinatePairs]
FROM dbo.tblRespondent
WHERE (latitude IS NULL AND longitude IS NOT NULL)
   OR (latitude IS NOT NULL AND longitude IS NULL);
GO


--Validatiod Expected
--Total cleaned respondents	= 874,434
--Respondents with recognized country =	862,778
--Respondents without recognized country =	11,656
--Questionnaire minimum/maximum	1–5
--Incomplete coordinate pairs =	0


-- ============================================================
-- 5. Cleanup
-- ============================================================

DROP TABLE IF EXISTS #ValidRespondents;
GO