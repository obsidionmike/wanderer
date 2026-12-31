defmodule WandererApp.Map.Server.TheraLayoutTest do
  use ExUnit.Case, async: true

  alias WandererApp.Map.Server.TheraLayout

  @thera %{position_x: -300, position_y: 450}

  test "every pair of systems sits on opposite sides of Thera" do
    40
    |> fill()
    |> Enum.chunk_every(2)
    |> Enum.each(fn [a, b] ->
      assert a.position_x + b.position_x == 2 * @thera.position_x
      assert a.position_y + b.position_y == 2 * @thera.position_y
    end)
  end

  test "a full ring is the same left to right and top to bottom" do
    offsets =
      MapSet.new(fill(20), &{&1.position_x - @thera.position_x, &1.position_y - @thera.position_y})

    assert MapSet.size(offsets) == 20
    assert MapSet.new(offsets, fn {x, y} -> {-x, y} end) == offsets
    assert MapSet.new(offsets, fn {x, y} -> {x, -y} end) == offsets
  end

  test "no two boxes overlap" do
    boxes = [@thera | fill(40)]

    for {a, i} <- Enum.with_index(boxes), {b, j} <- Enum.with_index(boxes), i < j do
      assert abs(a.position_x - b.position_x) > 130 or abs(a.position_y - b.position_y) > 34
    end
  end

  test "a closed hole's slot is reused and nothing else moves" do
    [first, second | rest] = fill(20)

    assert TheraLayout.next_position(@thera, [@thera, second | rest]) ==
             %{x: first.position_x, y: first.position_y}
  end

  test "skips a slot a pilot already put a system on" do
    [first | _] = fill(1)
    nudged = %{first | position_x: first.position_x + 20}

    refute TheraLayout.next_position(@thera, [@thera, nudged]) ==
             %{x: first.position_x, y: first.position_y}
  end

  test "gives up when both rings are full" do
    assert TheraLayout.next_position(@thera, [@thera | fill(40)]) == nil
  end

  defp fill(count) do
    1..count
    |> Enum.reduce([], fn _, placed ->
      %{x: x, y: y} = TheraLayout.next_position(@thera, [@thera | placed])
      placed ++ [%{position_x: x, position_y: y}]
    end)
  end
end
