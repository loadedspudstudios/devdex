-- 0001_extensions_and_enums.sql
create extension if not exists pgcrypto;

create type studio_role as enum ('owner', 'editor', 'viewer');
create type game_status as enum ('concept', 'prototype', 'alpha', 'beta', 'early_access', 'released', 'paused');
create type dev_log_status as enum ('draft', 'queued', 'publishing', 'published', 'partial', 'failed');
create type job_status as enum ('pending', 'running', 'succeeded', 'partial', 'failed', 'cancelled');
create type result_status as enum ('pending', 'running', 'succeeded', 'failed', 'skipped');

-- Shared trigger: keep updated_at current.
create function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;
