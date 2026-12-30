<?php

namespace App\Admin\Controllers;

use App\Models\AcademyCourse;
use OpenAdmin\Admin\Controllers\AdminController;
use OpenAdmin\Admin\Form;
use OpenAdmin\Admin\Grid;
use OpenAdmin\Admin\Show;
use Illuminate\Support\Str;

class AcademyCourseController extends AdminController
{
    protected $title = 'Academy Courses';

    protected function grid()
    {
        $grid = new Grid(new AcademyCourse());

        $grid->model()->orderByDesc('created_at');

        $grid->column('id', __('ID'))->sortable();

        $grid->column('title', __('Title'))->sortable()->searchable();

        $grid->column('slug', __('Slug'))
             ->display(fn($v) => $v ? '<code style="font-size:11px;">'.e($v).'</code>' : '—');

        $grid->column('video_url', __('Video'))
             ->display(function ($url) {
                 if (! $url) return '—';
                 $id = $this->youtubeId($url);
                 if ($id) {
                     return '<img src="https://img.youtube.com/vi/'.e($id).'/default.jpg" '
                          . 'style="width:60px;height:34px;object-fit:cover;border-radius:4px;">';
                 }
                 return '<a href="'.e($url).'" target="_blank" rel="noopener">Open video</a>';
             });

        $grid->column('document_url', __('Document'))
             ->display(function ($url) {
                 return $url
                     ? '<a href="'.e($url).'" target="_blank" rel="noopener">📄 View</a>'
                     : '—';
             });

        $grid->column('has_exam', __('Exam'))->switch([
            'on'  => ['value' => 1, 'text' => 'YES', 'color' => 'success'],
            'off' => ['value' => 0, 'text' => 'NO',  'color' => 'default'],
        ]);

        $grid->column('is_published', __('Published'))->switch([
            'on'  => ['value' => 1, 'text' => 'LIVE',  'color' => 'primary'],
            'off' => ['value' => 0, 'text' => 'DRAFT', 'color' => 'default'],
        ]);

        $grid->column('enrollment_count', __('Enrollments'))->sortable()->display(function ($v) {
            return number_format((int) $v);
        });

        $grid->column('created_at', __('Created At'))->display(function ($createdAt) {
            return $createdAt ? date('Y-m-d H:i', strtotime($createdAt)) : '—';
        });

        $grid->filter(function ($filter) {
            $filter->disableIdFilter();
            $filter->like('title', __('Title'));
            $filter->equal('has_exam', __('Has Exam'))->select([
                1 => 'Yes',
                0 => 'No',
            ]);
            $filter->equal('is_published', __('Published'))->select([
                1 => 'Published',
                0 => 'Draft',
            ]);
        });

        return $grid;
    }

    protected function detail($id)
    {
        $show = new Show(AcademyCourse::findOrFail($id));

        $show->field('id', __('ID'));
        $show->field('title', __('Title'));
        $show->field('slug', __('Slug'));

        $show->field('description', __('Description'))->unescape()->as(function ($v) {
            return nl2br(e($v ?? '—'));
        });

        $show->field('video_url', __('Video URL'))->link();

        $show->field('video_preview', __('Video Preview'))->unescape()->as(function () {
            $id = $this->youtubeId($this->video_url);
            if (! $id) return '—';
            return '<iframe width="480" height="270" '
                 . 'src="https://www.youtube.com/embed/'.e($id).'" '
                 . 'frameborder="0" allowfullscreen '
                 . 'style="border-radius:6px;"></iframe>';
        });

        $show->field('document_url', __('Document'))->as(function ($v) {
            return $v
                ? '<a href="'.e($v).'" target="_blank" rel="noopener">📄 Open document</a>'
                : '—';
        })->unescape();

        $show->field('has_exam', __('Has Exam'))->using([0 => 'No', 1 => 'Yes']);
        $show->field('is_published', __('Published'))->using([0 => 'Draft', 1 => 'Published']);
        $show->field('enrollment_count', __('Enrollment Count'));
        $show->field('created_at', __('Created At'));
        $show->field('updated_at', __('Updated At'));

        return $show;
    }

    protected function form()
    {
        $form = new Form(new AcademyCourse());

        $form->text('title', __('Title'))
             ->rules('required|max:255');

        $form->text('slug', __('Slug'))
             ->help('Leave empty to auto-generate from the title.')
             ->rules('nullable|max:255|unique:academy_courses,slug,{{id}}');

        $form->textarea('description', __('Description'))
             ->rows(6)
             ->rules('nullable|string');

        $form->url('video_url', __('Video URL'))
             ->help('YouTube URL (watch, youtu.be, embed, or shorts).')
             ->rules('nullable|url|max:500');

        // Document: keep only the URL (matches your model's document_url column).
        // If you'd rather upload a file, swap this for ->file('document_url') and add
        // a disk move — but then document_url must store the path, not a full URL.
        $form->url('document_url', __('Document URL'))
             ->help('External link (PDF, DOCX, etc.).')
             ->rules('nullable|url|max:500');

        $form->switch('has_exam', __('Has Exam'))
             ->default(0);

        $form->switch('is_published', __('Published'))
             ->default(0);

        $form->number('enrollment_count', __('Enrollment Count'))
             ->default(0)
             ->help('Read-only in normal flow — incremented when students enroll.')
             ->rules('nullable|integer|min:0');

        $form->saving(function (Form $form) {
            // Preserve model's slug rule: generate only when empty.
            if (empty($form->slug) && ! empty($form->title)) {
                $form->slug = Str::slug($form->title).'-'.Str::lower(Str::random(4));
            }
        });

        return $form;
    }

    /**
     * Extract the 11-char YouTube ID from any common URL form.
     * Returns null if the URL is not a YouTube link.
     */
    protected function youtubeId(?string $url): ?string
    {
        if (! $url) return null;

        $patterns = [
            '~youtu\.be/([A-Za-z0-9_\-]{11})~',
            '~youtube\.com/watch\?[^#]*v=([A-Za-z0-9_\-]{11})~',
            '~youtube\.com/embed/([A-Za-z0-9_\-]{11})~',
            '~youtube\.com/shorts/([A-Za-z0-9_\-]{11})~',
        ];

        foreach ($patterns as $p) {
            if (preg_match($p, $url, $m)) {
                return $m[1];
            }
        }

        return null;
    }
}