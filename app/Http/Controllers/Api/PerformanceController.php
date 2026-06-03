<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\PerformanceReview;
use Illuminate\Http\Request;

class PerformanceController extends Controller
{
    public function index(Request $request)
    {
        $query = PerformanceReview::with(['user.profile', 'reviewer']);
        if (!$request->user()->hasAnyRole(['admin', 'hr'])) {
            $query->where('user_id', $request->user()->id);
        }
        return response()->json($query->latest()->paginate(20));
    }

    public function store(Request $request)
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
            'period' => 'required|string',
            'overall_rating' => 'required|numeric|between:0,5',
        ]);
        $review = PerformanceReview::create([...$request->all(), 'reviewer_id' => $request->user()->id]);
        return response()->json($review->load(['user', 'reviewer']), 201);
    }

    public function update(Request $request, PerformanceReview $review)
    {
        $review->update($request->all());
        return response()->json($review);
    }
}
