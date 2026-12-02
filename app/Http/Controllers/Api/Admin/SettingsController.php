<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SettingsRequest;
use App\Support\ShopSettings;
use Illuminate\Http\JsonResponse;

class SettingsController extends Controller
{
    public function show(ShopSettings $settings): JsonResponse
    {
        return response()->json($settings->all());
    }

    public function update(SettingsRequest $request, ShopSettings $settings): JsonResponse
    {
        return response()->json($settings->update($request->validated()));
    }
}
