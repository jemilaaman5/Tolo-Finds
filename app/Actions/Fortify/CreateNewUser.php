<?php

namespace App\Actions\Fortify;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Laravel\Fortify\Contracts\CreatesNewUsers;
use Spatie\Permission\Models\Role;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules;

    public function create(array $input): User
    {
        Validator::make($input, [
            'name'         => ['required', 'string', 'min:2', 'max:120'],
            'email'        => ['required', 'string', 'email', 'max:200', Rule::unique(User::class)],
            'password'     => $this->passwordRules(),
            'accept_terms' => ['accepted'],
            'role'         => ['required', 'integer', Rule::in([1, 2])],
        ], [
            'accept_terms.accepted' => 'You must accept the Terms & Conditions.',
            'role.required'         => 'Please choose an account type.',
            'role.in'               => 'The selected account type is not allowed.',
        ])->validate();

        $user = User::create([
            'name'              => $input['name'],
            'email'             => $input['email'],
            'password'          => Hash::make($input['password']),
            'email_verified_at' => now(),
        ]);

        // syncRoles — always exactly one role
        $role = Role::whereIn('id', [1, 2])->findOrFail($input['role']);
        $user->syncRoles([$role]);

        return $user;
    }
}