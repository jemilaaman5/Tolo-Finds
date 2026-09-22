<?php

namespace App\Actions\Fortify;

use App\Models\User;
use App\Services\RecaptchaService;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Laravel\Fortify\Contracts\CreatesNewUsers;
use Laravel\Fortify\Rules\Password;
use Spatie\Permission\Models\Role;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules;

    public function __construct(
        protected RecaptchaService $recaptcha
    ) {}

    public function create(array $input): User
    {
        Validator::make($input, [
            'name'                 => ['required', 'string', 'min:2', 'max:120'],
            'email'                => ['required', 'string', 'email:rfc', 'max:200', 'unique:users,email'],
            'password'             => ['required', 'string', 'min:8', 'max:72', 'confirmed', 'regex:/^(?=.*[A-Za-z])(?=.*\d).+$/'],
            'role'                 => ['required', 'integer', 'in:1,2'],
            'accept_terms'         => ['accepted'],
            'g-recaptcha-response' => ['required', 'string'],
        ], [
            'name.regex'            => "Name can only contain letters, spaces, and ' - . characters.",
            'password.regex'        => 'Password must contain at least one letter and one number.',
            'role.in'               => 'Please choose a valid account type.',
            'accept_terms.accepted' => 'You must accept the Terms & Conditions to register.',
            'g-recaptcha-response.required' => 'Please complete the reCAPTCHA challenge.',
        ])->validate();

        // Verify reCAPTCHA token with Google
        $recaptchaResult = $this->recaptcha->verify(
            $input['g-recaptcha-response'],
            request()->ip()
        );

        if (! $recaptchaResult['success']) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'g-recaptcha-response' => $recaptchaResult['message'],
            ]);
        }

        $user = User::create([
            'name'     => $input['name'],
            'email'    => $input['email'],
            'password' => Hash::make($input['password']),
        ]);

        // Assign the selected role
        $role = Role::findOrFail((int) $input['role']);
        $user->assignRole($role);

        return $user;
    }
}