-- Each row belongs to one account; composite keys prevent cross-account links.
CREATE TABLE notebook_task (
    user_id UUID NOT NULL REFERENCES app_user(id),
    id VARCHAR(128) NOT NULL,
    title VARCHAR(120) NOT NULL,
    emoji VARCHAR(64) NOT NULL DEFAULT '',
    pinned BOOLEAN NOT NULL DEFAULT FALSE,
    position INTEGER NOT NULL CHECK (position >= 0),
    PRIMARY KEY (user_id, id)
);

CREATE TABLE daily_plan (
    user_id UUID NOT NULL REFERENCES app_user(id),
    plan_date DATE NOT NULL,
    PRIMARY KEY (user_id, plan_date)
);

CREATE TABLE plan_item (
    user_id UUID NOT NULL,
    plan_date DATE NOT NULL,
    id VARCHAR(128) NOT NULL,
    notebook_task_id VARCHAR(128),
    title VARCHAR(120) NOT NULL,
    emoji VARCHAR(64) NOT NULL DEFAULT '',
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    position INTEGER NOT NULL CHECK (position >= 0),
    PRIMARY KEY (user_id, plan_date, id),
    FOREIGN KEY (user_id, plan_date) REFERENCES daily_plan(user_id, plan_date),
    FOREIGN KEY (user_id, notebook_task_id) REFERENCES notebook_task(user_id, id)
);

CREATE TABLE planner_settings (
    user_id UUID PRIMARY KEY REFERENCES app_user(id),
    settings JSONB NOT NULL DEFAULT '{}'::jsonb,
    CHECK (jsonb_typeof(settings) = 'object')
);

CREATE TABLE planner_revision (
    user_id UUID PRIMARY KEY REFERENCES app_user(id),
    revision BIGINT NOT NULL DEFAULT 0 CHECK (revision >= 0)
);
