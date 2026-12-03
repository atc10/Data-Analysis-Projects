CREATE TABLE dbo.tblQuestion
(
    question_code   varchar(5)   NOT NULL,
    trait_code      varchar(3)   NOT NULL,
    trait_name      varchar(30)  NOT NULL,
    question_num    tinyint      NOT NULL,
    question_text   varchar(250) NOT NULL,
    is_reverse      bit          NOT NULL,
    display_order   tinyint      NOT NULL,

    CONSTRAINT PK_tblQuestion
        PRIMARY KEY (question_code),

    CONSTRAINT UQ_tblQuestion_TraitQuestion
        UNIQUE (trait_code, question_num)
);
GO

INSERT INTO dbo.tblQuestion
    (question_code, trait_code, trait_name, question_num,
     question_text, is_reverse, display_order)
VALUES

-- Extraversion
('EXT1','EXT','Extraversion',1,'I am the life of the party.',0,1),
('EXT2','EXT','Extraversion',2,'I don''t talk a lot.',1,2),
('EXT3','EXT','Extraversion',3,'I feel comfortable around people.',0,3),
('EXT4','EXT','Extraversion',4,'I keep in the background.',1,4),
('EXT5','EXT','Extraversion',5,'I start conversations.',0,5),
('EXT6','EXT','Extraversion',6,'I have little to say.',1,6),
('EXT7','EXT','Extraversion',7,'I talk to a lot of different people at parties.',0,7),
('EXT8','EXT','Extraversion',8,'I don''t like to draw attention to myself.',1,8),
('EXT9','EXT','Extraversion',9,'I don''t mind being the center of attention.',0,9),
('EXT10','EXT','Extraversion',10,'I am quiet around strangers.',1,10),

-- Emotional Stability
('EST1','EST','Emotional Stability',1,'I get stressed out easily.',1,1),
('EST2','EST','Emotional Stability',2,'I am relaxed most of the time.',0,2),
('EST3','EST','Emotional Stability',3,'I worry about things.',1,3),
('EST4','EST','Emotional Stability',4,'I seldom feel blue.',0,4),
('EST5','EST','Emotional Stability',5,'I am easily disturbed.',1,5),
('EST6','EST','Emotional Stability',6,'I get upset easily.',1,6),
('EST7','EST','Emotional Stability',7,'I change my mood a lot.',1,7),
('EST8','EST','Emotional Stability',8,'I have frequent mood swings.',1,8),
('EST9','EST','Emotional Stability',9,'I get irritated easily.',1,9),
('EST10','EST','Emotional Stability',10,'I often feel blue.',1,10),

-- Agreeableness
('AGR1','AGR','Agreeableness',1,'I feel little concern for others.',1,1),
('AGR2','AGR','Agreeableness',2,'I am interested in people.',0,2),
('AGR3','AGR','Agreeableness',3,'I insult people.',1,3),
('AGR4','AGR','Agreeableness',4,'I sympathize with others'' feelings.',0,4),
('AGR5','AGR','Agreeableness',5,'I am not interested in other people''s problems.',1,5),
('AGR6','AGR','Agreeableness',6,'I have a soft heart.',0,6),
('AGR7','AGR','Agreeableness',7,'I am not really interested in others.',1,7),
('AGR8','AGR','Agreeableness',8,'I take time out for others.',0,8),
('AGR9','AGR','Agreeableness',9,'I feel others'' emotions.',0,9),
('AGR10','AGR','Agreeableness',10,'I make people feel at ease.',0,10),

-- Conscientiousness
('CSN1','CSN','Conscientiousness',1,'I am always prepared.',0,1),
('CSN2','CSN','Conscientiousness',2,'I leave my belongings around.',1,2),
('CSN3','CSN','Conscientiousness',3,'I pay attention to details.',0,3),
('CSN4','CSN','Conscientiousness',4,'I make a mess of things.',1,4),
('CSN5','CSN','Conscientiousness',5,'I get chores done right away.',0,5),
('CSN6','CSN','Conscientiousness',6,'I often forget to put things back in their proper place.',1,6),
('CSN7','CSN','Conscientiousness',7,'I like order.',0,7),
('CSN8','CSN','Conscientiousness',8,'I shirk my duties.',1,8),
('CSN9','CSN','Conscientiousness',9,'I follow a schedule.',0,9),
('CSN10','CSN','Conscientiousness',10,'I am exacting in my work.',0,10),

-- Openness / Intellect
('OPN1','OPN','Openness',1,'I have a rich vocabulary.',0,1),
('OPN2','OPN','Openness',2,'I have difficulty understanding abstract ideas.',1,2),
('OPN3','OPN','Openness',3,'I have a vivid imagination.',0,3),
('OPN4','OPN','Openness',4,'I am not interested in abstract ideas.',1,4),
('OPN5','OPN','Openness',5,'I have excellent ideas.',0,5),
('OPN6','OPN','Openness',6,'I do not have a good imagination.',1,6),
('OPN7','OPN','Openness',7,'I am quick to understand things.',0,7),
('OPN8','OPN','Openness',8,'I use difficult words.',0,8),
('OPN9','OPN','Openness',9,'I spend time reflecting on things.',0,9),
('OPN10','OPN','Openness',10,'I am full of ideas.',0,10);

GO




SELECT *
FROM dbo.tblQuestion;
