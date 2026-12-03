-- 홈페이지 제작·채용 기능·유지관리 전용 프로젝트 지원. 기존 서비스 값은 유지합니다.
begin;
alter table public.discovery_projects add column if not exists website_management boolean not null default false;
alter table public.discovery_projects drop constraint if exists discovery_projects_at_least_one_service;
alter table public.discovery_projects add constraint discovery_projects_at_least_one_service check (ai_management or naver_management or website_management);
comment on column public.discovery_projects.website_management is '홈페이지 제작·채용 기능·유지관리 이용 여부';
commit;
