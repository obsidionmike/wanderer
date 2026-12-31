defmodule WandererApp.Map.Server.TheraImpl do
  @moduledoc """
  Keeps a map's Thera connections in step with EVE Scout, for maps that switched it on.

  Every connection added here is tagged in its `custom_info`, and only tagged connections are ever
  changed or removed. Systems are never removed here: once a system has no connections, pilots or
  pings left, the map's regular cleanup takes it off, as it does for any other unlocked system.
  """

  require Logger

  alias WandererApp.Map.PositionCalculator
  alias WandererApp.Map.Server.{ConnectionsImpl, SystemsImpl, TheraLayout}
  alias WandererApp.Server.TheraDataFetcher

  @thera 31_000_005
  @source "eve_scout"

  def sync(map_id) do
    with true <- WandererApp.Cache.lookup!("map_#{map_id}:started", false),
         {:ok, map} <- WandererApp.Map.get_map(map_id) do
      sync(map_id, enabled?(map), TheraDataFetcher.get_connections())
    else
      _ -> :ok
    end
  end

  defp sync(map_id, false, _holes) do
    map_id |> scout_connections() |> Enum.each(&remove(map_id, &1))
    WandererApp.Cache.delete(handled_key(map_id))
    :ok
  end

  # No data means EVE Scout is unreachable or not loaded yet, not that every hole closed.
  defp sync(_map_id, true, []), do: :ok

  defp sync(map_id, true, holes) do
    open_ids = MapSet.new(holes, & &1.scout_id)

    map_id
    |> scout_connections()
    |> Enum.reject(&(scout_id(&1) in open_ids))
    |> Enum.each(&remove(map_id, &1))

    case WandererApp.Map.find_system_by_location(map_id, %{solar_system_id: @thera}) do
      nil -> WandererApp.Cache.delete(handled_key(map_id))
      thera -> sync_holes(map_id, thera, holes)
    end

    :ok
  end

  # Remembers the holes already dealt with, so one that a pilot deletes by hand isn't put back.
  defp sync_holes(map_id, thera, holes) do
    handled = WandererApp.Cache.lookup!(handled_key(map_id), MapSet.new())

    now_handled =
      holes
      |> Enum.filter(&(sync_hole(map_id, thera, &1, handled) == :ok))
      |> MapSet.new(& &1.scout_id)

    WandererApp.Cache.put(handled_key(map_id), now_handled)
  end

  defp sync_hole(map_id, thera, hole, handled) do
    {:ok, connection} =
      WandererApp.Map.find_connection(map_id, @thera, hole.source_solar_system_id)

    cond do
      is_nil(connection) and hole.scout_id in handled -> :ok
      is_nil(connection) -> add(map_id, thera, hole)
      scout_id(connection) == hole.scout_id -> shorten_time(map_id, connection, hole)
      true -> :ok
    end
  end

  defp add(map_id, thera, hole) do
    with :ok <- ensure_system(map_id, thera, hole.source_solar_system_id),
         {:ok, _connection} <-
           ConnectionsImpl.add_scout_connection(map_id, %{
             solar_system_source: @thera,
             solar_system_target: hole.source_solar_system_id,
             ship_size_type: ship_size(hole.max_ship_size),
             time_status: time_status(hole.remaining_hours),
             wormhole_type: hole.wormhole_type,
             custom_info: tag(hole)
           }) do
      :ok
    else
      error ->
        Logger.warning("[Thera] Failed to add connection: #{inspect(error)}")
        :error
    end
  end

  defp ensure_system(map_id, thera, solar_system_id) do
    case WandererApp.Map.find_system_by_location(map_id, %{solar_system_id: solar_system_id}) do
      nil ->
        %{x: x, y: y} = position(map_id, thera)

        SystemsImpl.add_system(
          map_id,
          %{solar_system_id: solar_system_id, coordinates: %{"x" => x, "y" => y}},
          nil,
          nil,
          []
        )

      _system ->
        :ok
    end
  end

  defp position(map_id, thera) do
    with {:ok, systems} <- WandererApp.Map.list_systems(map_id),
         %{} = slot <- TheraLayout.next_position(thera, systems) do
      slot
    else
      _ ->
        {:ok, %{map_opts: map_opts}} = WandererApp.Map.get_map_state(map_id)
        PositionCalculator.get_new_system_position(thera, "rtree_#{map_id}", map_opts)
    end
  end

  # Only ever moves towards end of life, so a pilot who marks a hole as dying isn't overruled.
  defp shorten_time(map_id, %{time_status: current} = connection, hole) do
    new = time_status(hole.remaining_hours)

    if current in [nil, 0] or new < current do
      ConnectionsImpl.update_connection_time_status(map_id, %{
        solar_system_source_id: connection.solar_system_source,
        solar_system_target_id: connection.solar_system_target,
        time_status: new
      })
    end

    :ok
  end

  defp remove(map_id, connection), do: ConnectionsImpl.remove_scout_connection(map_id, connection)

  defp scout_connections(map_id) do
    map_id
    |> WandererApp.Map.list_connections!()
    |> Enum.reject(&is_nil(scout_id(&1)))
  end

  defp scout_id(%{custom_info: custom_info}) when is_binary(custom_info) do
    case Jason.decode(custom_info) do
      {:ok, %{"source" => @source, "id" => id}} -> id
      _ -> nil
    end
  end

  defp scout_id(_connection), do: nil

  defp tag(hole) do
    Jason.encode!(%{
      source: @source,
      id: hole.scout_id,
      signature: hole.signature,
      far_signature: hole.far_signature,
      wormhole_type: hole.wormhole_type
    })
  end

  defp enabled?(map), do: Map.get(map.options || %{}, "map_thera") == "true"

  defp handled_key(map_id), do: "map_#{map_id}:thera_handled"

  defp ship_size("small"), do: 0
  defp ship_size("medium"), do: 1
  defp ship_size("xlarge"), do: 3
  defp ship_size("capital"), do: 4
  defp ship_size(_large), do: 2

  # Time statuses run from 1 (under an hour left) to 6 (under 48 hours left).
  defp time_status(hours) when hours <= 1, do: 1
  defp time_status(hours) when hours <= 4, do: 2
  defp time_status(hours) when hours <= 16, do: 4
  defp time_status(hours) when hours <= 24, do: 5
  defp time_status(_hours), do: 6
end
