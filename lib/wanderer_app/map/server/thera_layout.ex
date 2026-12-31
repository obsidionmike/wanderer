defmodule WandererApp.Map.Server.TheraLayout do
  @moduledoc """
  Places the systems Thera connects to in a ring around it.

  The ring is a fixed set of slots, so a system keeps its place while other holes open and close.
  Slots are handed out in opposite pairs, which keeps the ring balanced while it fills up.
  """

  # Box size plus a small gap: two boxes closer than this on both axes would touch
  @min_dx 140
  @min_dy 42
  @grid 15

  @slots 20
  # Width, height and starting angle. The second ring is only used once the first is full.
  @rings [{480, 300, 0}, {720, 450, 9}]
  @pairs [0, 5, 2, 8, 3, 7, 1, 9, 4, 6]

  @offsets (for {rx, ry, start} <- @rings, pair <- @pairs, slot <- [pair, pair + div(@slots, 2)] do
              angle = (start + slot * 360 / @slots) * :math.pi() / 180

              {round(rx * :math.cos(angle) / @grid) * @grid,
               round(ry * :math.sin(angle) / @grid) * @grid}
            end)

  @doc "The next free slot around `thera`, or nil when both rings are full."
  def next_position(%{position_x: thera_x, position_y: thera_y}, systems) do
    @offsets
    |> Enum.map(fn {dx, dy} -> %{x: thera_x + dx, y: thera_y + dy} end)
    |> Enum.find(fn slot -> not Enum.any?(systems, &touches?(slot, &1)) end)
  end

  defp touches?(%{x: x, y: y}, %{position_x: other_x, position_y: other_y}),
    do: abs(x - other_x) < @min_dx and abs(y - other_y) < @min_dy
end
