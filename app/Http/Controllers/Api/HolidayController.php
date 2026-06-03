<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Holiday;
use Illuminate\Http\Request;

class HolidayController extends Controller
{
    public function index(Request $request)
    {
        $year = $request->year ?? now()->year;
        return response()->json(Holiday::whereYear('date', $year)->orderBy('date')->get());
    }

    public function store(Request $request)
    {
        $request->validate(['name' => 'required', 'date' => 'required|date']);
        $holiday = Holiday::create($request->all());
        return response()->json($holiday, 201);
    }

    public function update(Request $request, Holiday $holiday)
    {
        $holiday->update($request->all());
        return response()->json($holiday);
    }

    public function destroy(Holiday $holiday)
    {
        $holiday->delete();
        return response()->json(['message' => 'Holiday deleted']);
    }
}
