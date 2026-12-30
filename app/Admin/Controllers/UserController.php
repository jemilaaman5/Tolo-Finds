<?php

namespace App\Admin\Controllers;

use App\Models\User;
use OpenAdmin\Admin\Controllers\AdminController;
use OpenAdmin\Admin\Form;
use OpenAdmin\Admin\Grid;
use OpenAdmin\Admin\Show;
use Spatie\Permission\Models\Role;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use App\Mail\UserRegistered;

class UserController extends AdminController
{
    protected $title = 'Users';

    /** Holds the plain PIN so we can email it after save. */
    protected ?string $lastPlainPin = null;

    /* =====================================================================
     | GRID — basic columns + quick search
     * =================================================================== */
    protected function grid()
    {
        $grid = new Grid(new User());

        $grid->model()->with(['roles'])->orderByDesc('id');

        /* ---- Quick search (top-right box) ------------------------------
         | Searches across name, nickname, email, phone, referral code.
         */
        $grid->quickSearch(function ($model, $query) {
            $model->where(function ($q) use ($query) {
                $q->where('full_name',       'like', "%{$query}%")
                  ->orWhere('nickname',      'like', "%{$query}%")
                  ->orWhere('email',         'like', "%{$query}%")
                  ->orWhere('phone',         'like', "%{$query}%")
                  ->orWhere('referral_code', 'like', "%{$query}%");
            });
        });

        /* ---- Columns -------------------------------------------------- */
        $grid->column('id', __('ID'))->sortable();

        $grid->column('full_name', __('Name'))
            ->display(fn () => $this->display_name)
            ->sortable();

        $grid->column('email', __('Email'))->copyable();

        $grid->column('phone', __('Phone'))->copyable();

        $grid->column('roles', __('Roles'))
            ->display(fn ($roles) => collect($roles)->pluck('name')->implode(', '))
            ->label('info');

        $grid->column('is_active', __('Active'))->bool();

        /* ---- Advanced filters ---------------------------------------- */
        $grid->filter(function ($filter) {
            $filter->disableIdFilter();

            $filter->like('full_name', 'Name');
            $filter->like('email', 'Email');
            $filter->like('phone', 'Phone');

            $filter->equal('is_active', 'Active')->radio([
                1 => 'Yes',
                0 => 'No',
            ]);

            $filter->where(function ($query) {
                $query->whereHas('roles', function ($q) {
                    $q->whereIn('name', $this->input);
                });
            }, 'Roles')->multipleSelect(Role::pluck('name', 'name'));
        });

        return $grid;
    }

    /* =====================================================================
     | DETAIL
     * =================================================================== */
    protected function detail($id)
    {
        $show = new Show(User::with(['roles'])->findOrFail($id));

        $show->field('id', __('ID'));

        $show->field('avatar_emoji', __('Avatar'))->as(function () {
            return $this->avatar_path
                ? "<img src='{$this->avatar_path}' style='height:64px;width:64px;border-radius:50%;' />"
                : ($this->avatar_emoji ?: '👤');
        })->unescape();

        $show->field('full_name', __('Full Name'));
        $show->field('nickname', __('Nickname'));
        $show->field('email', __('Email'));
        $show->field('phone', __('Phone'));
        $show->field('occupation', __('Occupation'));
        $show->field('address', __('Address'));

        $show->field('roles', __('Roles'))->as(function ($roles) {
            return $roles->pluck('name')->implode(', ');
        });

        $show->field('role', __('Base Role'));
        $show->field('is_active', __('Active'))->using([1 => 'Yes', 0 => 'No']);

        $show->divider();

        $show->field('email_verified_at', __('Email Verified'));
        $show->field('phone_verified_at', __('Phone Verified'));
        $show->field('pin_set_at', __('PIN Set At'));
        $show->field('last_seen_at', __('Last Seen'));
        $show->field('network_seen_at', __('Network Seen'));
        $show->field('created_at', __('Created At'));
        $show->field('updated_at', __('Updated At'));

        $show->divider();

        $show->field('identity_status', __('Identity Status'));
        $show->field('identity_rejection_reason', __('Identity Rejection Reason'));
        $show->field('identity_verified_at', __('Identity Verified At'));
        $show->field('fayda_number', __('Fayda Number'));

        $show->divider();

        $show->field('address_region', __('Region'));
        $show->field('address_city', __('City'));
        $show->field('address_woreda', __('Woreda'));
        $show->field('address_kebele', __('Kebele'));
        $show->field('address_house_number', __('House Number'));
        $show->field('address_latitude', __('Latitude'));
        $show->field('address_longitude', __('Longitude'));
        $show->field('address_status', __('Address Status'));
        $show->field('address_verified_at', __('Address Verified At'));

        $show->divider();

        $show->field('referral_code', __('Referral Code'));
        $show->field('referred_by_user_id', __('Referred By'));

        return $show;
    }

    /* =====================================================================
     | FORM
     * =================================================================== */
    protected function form()
    {
        $form = new Form(new User());

        $id = $form->model()->id;

        /* -------------------- Account -------------------- */
        $form->tab('Account', function (Form $form) use ($id) {

            $form->text('full_name', __('Full Name'))
                ->rules('required|string|max:255');

            $form->text('nickname', __('Nickname'))
                ->rules('nullable|string|max:255');

            $form->email('email', __('Email'))
                ->rules("required|email|unique:users,email,{$id}");

            $form->text('phone', __('Phone'))
                ->rules("nullable|string|max:32|unique:users,phone,{$id}");

            $form->text('occupation', __('Occupation'));

            $form->image('avatar_path', __('Avatar'))
                ->uniqueName()
                ->move('avatars')
                ->help('Upload a profile picture (optional)');

            $form->text('avatar_emoji', __('Avatar Emoji'))
                ->default('👤')
                ->help('Used if no avatar image is uploaded');

            $form->text('address', __('Address'));

            $form->select('role', __('Base Role'))
                ->options([
                    'customer' => 'Customer',
                    'provider' => 'Provider',
                    'admin'    => 'Admin',
                ])
                ->default('customer')
                ->rules('required');

            $form->switch('is_active', __('Active'))->default(1);

            $form->multipleSelect('roles', __('Spatie Roles'))
                ->options(Role::pluck('name', 'id'))
                ->help('Permissions are inherited from the selected roles');
        });

        /* -------------------- Security -------------------- */
        $form->tab('Security', function (Form $form) {

            $form->text('pin_hash', __('PIN'))
                ->default(fn () => $this->generatePin())
                ->help('Leave blank to auto-generate a 6-digit PIN. Stored hashed.')
                ->rules('nullable|string|min:4|max:12');

            $form->datetime('pin_set_at', __('PIN Set At'))->default(now());

            $form->display('email_verified_at', __('Email Verified At'));
            $form->display('phone_verified_at', __('Phone Verified At'));

            $form->switch('email_verified', __('Mark Email Verified'))->default(0);
        });

        /* -------------------- Identity (KYC) -------------------- */
        $form->tab('Identity (KYC)', function (Form $form) {

            $form->text('fayda_number', __('Fayda Number'));

            $form->select('identity_status', __('Identity Status'))
                ->options([
                    'none'     => 'None',
                    'pending'  => 'Pending',
                    'verified' => 'Verified',
                    'rejected' => 'Rejected',
                ])
                ->default('none');

            $form->textarea('identity_rejection_reason', __('Rejection Reason'))->rows(3);

            $form->datetime('identity_verified_at', __('Verified At'));
        });

        /* -------------------- Address Verification -------------------- */
        $form->tab('Address Verification', function (Form $form) {

            $form->text('address_region', __('Region'));
            $form->text('address_city', __('City'));
            $form->text('address_woreda', __('Woreda'));
            $form->text('address_kebele', __('Kebele'));
            $form->text('address_house_number', __('House Number'));

            $form->decimal('address_latitude', __('Latitude'));
            $form->decimal('address_longitude', __('Longitude'));

            $form->select('address_status', __('Address Status'))
                ->options([
                    'none'     => 'None',
                    'pending'  => 'Pending',
                    'verified' => 'Verified',
                    'rejected' => 'Rejected',
                ])
                ->default('none');

            $form->datetime('address_verified_at', __('Verified At'));
        });

        /* -------------------- Referral -------------------- */
        $form->tab('Referral', function (Form $form) use ($id) {

            $form->text('referral_code', __('Referral Code'))
                ->default(fn () => User::generateReferralCode())
                ->rules("nullable|string|max:32|unique:users,referral_code,{$id}");

            $form->select('referred_by_user_id', __('Referred By'))
                ->options(User::query()->pluck('email', 'id'));
        });

        /* -------------------- Saving -------------------- */
        $form->saving(function (Form $form) {

            $rawPin = $form->pin_hash;

            if (! empty($rawPin) && ! Hash::needsRehash($rawPin)) {
                if (strlen($rawPin) <= 12 && ! preg_match('/^\$2[aby]\$/', $rawPin)) {
                    $form->pin_hash   = Hash::make($rawPin);
                    $form->pin_set_at = now();
                }
            } elseif (empty($rawPin)) {
                if (! $form->model()->exists) {
                    $form->pin_hash   = Hash::make($this->generatePin());
                    $form->pin_set_at = now();
                } else {
                    $form->removeInput('pin_hash');
                }
            }

            if ($form->email_verified && ! $form->model()->email_verified_at) {
                $form->model()->email_verified_at = now();
            }
            $form->removeInput('email_verified');
        });

        /* -------------------- Saved -------------------- */
        $form->saved(function (Form $form) {
            /** @var User $user */
            $user = $form->model();

            $roleIds = $form->roles;
            if (is_array($roleIds)) {
                $roleNames = Role::whereIn('id', $roleIds)->pluck('name')->toArray();
                $user->syncRoles($roleNames);
            }

            if ($form->isCreating() && $this->lastPlainPin) {
                Mail::to($user->email)->send(new UserRegistered($user, $this->lastPlainPin));
            }
        });

        return $form;
    }

    /* =====================================================================
     | Helpers
     * =================================================================== */
    protected function generatePin(): string
    {
        $pin = (string) random_int(100000, 999999);
        $this->lastPlainPin = $pin;
        return $pin;
    }

    protected function generatePassword(): string
    {
        return Str::random(12);
    }
}