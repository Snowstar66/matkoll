-- Högtider: a feast can be put away in the archive (archived) when it is done, and taken out again or copied for next time.

set local lock_timeout = '5s';

alter table public.occasion drop constraint occasion_status_check;
alter table public.occasion add constraint occasion_status_check check (status in ('planning', 'paused', 'locked', 'archived'));
