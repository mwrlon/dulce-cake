<?php

namespace Tests\Unit;

use App\Enums\OrderStatus;
use PHPUnit\Framework\TestCase;

class OrderStatusTest extends TestCase
{
    public function test_status_only_moves_forward(): void
    {
        $this->assertTrue(OrderStatus::Pending->canTransitionTo(OrderStatus::Confirmed));
        $this->assertTrue(OrderStatus::Pending->canTransitionTo(OrderStatus::Ready));
        $this->assertFalse(OrderStatus::Preparing->canTransitionTo(OrderStatus::Pending));
        $this->assertFalse(OrderStatus::Confirmed->canTransitionTo(OrderStatus::Confirmed));
    }

    public function test_open_orders_can_be_cancelled(): void
    {
        foreach ([OrderStatus::Pending, OrderStatus::Confirmed, OrderStatus::Preparing, OrderStatus::Ready] as $status) {
            $this->assertTrue($status->canTransitionTo(OrderStatus::Cancelled));
        }
    }

    public function test_final_statuses_are_locked(): void
    {
        foreach ([OrderStatus::Delivered, OrderStatus::Cancelled] as $final) {
            $this->assertTrue($final->isFinal());

            foreach (OrderStatus::cases() as $other) {
                $this->assertFalse($final->canTransitionTo($other));
            }
        }
    }
}
