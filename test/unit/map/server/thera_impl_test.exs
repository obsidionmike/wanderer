defmodule WandererApp.Map.Server.TheraImplTest do
  use WandererApp.DataCase, async: false

  alias WandererApp.Map.Server.TheraImpl
  alias WandererAppWeb.Factory

  @thera 31_000_005
  @mimen 30_001_676
  @hrober 30_002_392

  setup do
    WandererApp.MapTestHelpers.setup_ddrt_mocks()

    WandererApp.MapTestHelpers.setup_system_static_info_cache(%{
      @thera => static_info(@thera, "Thera", 12),
      @mimen => static_info(@mimen, "Mimen", 7),
      @hrober => static_info(@hrober, "Hrober", 8)
    })

    previous = WandererApp.Cache.get(:thera_data_fetcher)

    character = Factory.create_character()
    map = Factory.create_map(%{owner_id: character.id})
    thera = Factory.create_map_system(map.id, %{solar_system_id: @thera, locked: true})

    cached = %WandererApp.Map{map_id: map.id, name: map.name, systems: %{@thera => thera}}
    Cachex.put(:map_cache, map.id, cached)

    Cachex.put(:map_state_cache, map.id, %{
      map_id: map.id,
      map: cached,
      map_opts: [layout: "left_to_right", store_custom_labels: false]
    })

    WandererApp.Cache.put("map_#{map.id}:started", true)
    switch(map.id, "true")

    on_exit(fn ->
      WandererApp.Cache.put(:thera_data_fetcher, previous || [])
      WandererApp.Cache.delete("map_#{map.id}:started")
      WandererApp.Cache.delete("map_#{map.id}:thera_handled")
      Cachex.del(:map_cache, map.id)
      Cachex.del(:map_state_cache, map.id)
    end)

    %{map_id: map.id}
  end

  test "does nothing while the switch is off", %{map_id: map_id} do
    switch(map_id, "false")
    sync(map_id, [hole("1", @mimen)])

    assert connected(map_id) == []
    refute on_map?(map_id, @mimen)
  end

  test "puts new systems on opposite sides of Thera", %{map_id: map_id} do
    sync(map_id, [hole("1", @mimen), hole("2", @hrober)])

    thera = WandererApp.Map.find_system_by_location(map_id, %{solar_system_id: @thera})
    mimen = WandererApp.Map.find_system_by_location(map_id, %{solar_system_id: @mimen})
    hrober = WandererApp.Map.find_system_by_location(map_id, %{solar_system_id: @hrober})

    assert mimen.position_x - thera.position_x == thera.position_x - hrober.position_x
    assert mimen.position_x != thera.position_x
    assert mimen.position_y == thera.position_y
    assert hrober.position_y == thera.position_y
  end

  test "does nothing when the setting was never saved", %{map_id: map_id} do
    WandererApp.Map.update_map(map_id, %{options: nil})
    sync(map_id, [hole("1", @mimen)])

    assert connected(map_id) == []
  end

  test "adds the system and its tagged connection once", %{map_id: map_id} do
    sync(map_id, [hole("1", @mimen, max_ship_size: "xlarge", remaining_hours: 10)])
    sync(map_id, [hole("1", @mimen, max_ship_size: "xlarge", remaining_hours: 10)])

    assert on_map?(map_id, @mimen)
    assert [connection] = WandererApp.Map.list_connections!(map_id)
    assert connection.solar_system_source == @thera
    assert connection.solar_system_target == @mimen
    assert connection.ship_size_type == 3
    assert connection.time_status == 4
    assert connection.wormhole_type == "B449"

    assert %{"source" => "eve_scout", "id" => "1", "signature" => "ABC-123"} =
             Jason.decode!(connection.custom_info)

    assert {:ok, [_saved]} = WandererApp.MapConnectionRepo.get_by_map(map_id)
  end

  test "adds nothing when Thera isn't on the map", %{map_id: map_id} do
    WandererApp.Map.remove_system(map_id, @thera)
    sync(map_id, [hole("1", @mimen)])

    assert connected(map_id) == []
    refute on_map?(map_id, @mimen)
  end

  test "removes only the connection EVE Scout dropped, and keeps the system", %{map_id: map_id} do
    sync(map_id, [hole("1", @mimen), hole("2", @hrober)])
    assert connected(map_id) == [@mimen, @hrober]

    sync(map_id, [hole("2", @hrober)])

    assert connected(map_id) == [@hrober]
    assert on_map?(map_id, @mimen)
    assert {:ok, [_saved]} = WandererApp.MapConnectionRepo.get_by_map(map_id)
  end

  test "removes nothing when EVE Scout has no data", %{map_id: map_id} do
    sync(map_id, [hole("1", @mimen)])
    sync(map_id, [])

    assert connected(map_id) == [@mimen]
  end

  test "never touches a connection mapped by hand", %{map_id: map_id} do
    by_hand(map_id, @mimen)

    sync(map_id, [hole("1", @mimen, remaining_hours: 1)])
    assert [%{custom_info: nil, time_status: 0}] = WandererApp.Map.list_connections!(map_id)

    sync(map_id, [hole("2", @hrober)])
    assert connected(map_id) == [@mimen, @hrober]

    switch(map_id, "false")
    sync(map_id, [hole("2", @hrober)])
    assert connected(map_id) == [@mimen]
  end

  test "keeps a linked signature on the system when its connection goes", %{map_id: map_id} do
    sync(map_id, [hole("1", @mimen), hole("2", @hrober)])

    {:ok, system} = WandererApp.MapSystemRepo.get_by_map_and_solar_system_id(map_id, @mimen)
    WandererApp.MapSystemRepo.update_linked_sig_eve_id(system, %{linked_sig_eve_id: "XYZ-789"})

    sync(map_id, [hole("2", @hrober)])

    {:ok, system} = WandererApp.MapSystemRepo.get_by_map_and_solar_system_id(map_id, @mimen)
    assert system.linked_sig_eve_id == "XYZ-789"
  end

  test "doesn't put back a connection a pilot deleted", %{map_id: map_id} do
    sync(map_id, [hole("1", @mimen), hole("2", @hrober)])

    WandererApp.Map.Server.ConnectionsImpl.delete_connection(map_id, %{
      solar_system_source_id: @thera,
      solar_system_target_id: @mimen
    })

    sync(map_id, [hole("1", @mimen), hole("2", @hrober)])
    assert connected(map_id) == [@hrober]
  end

  test "shortens the time left but never lengthens it", %{map_id: map_id} do
    sync(map_id, [hole("1", @mimen, remaining_hours: 10)])
    sync(map_id, [hole("1", @mimen, remaining_hours: 3)])
    assert [%{time_status: 2}] = WandererApp.Map.list_connections!(map_id)

    sync(map_id, [hole("1", @mimen, remaining_hours: 10)])
    assert [%{time_status: 2}] = WandererApp.Map.list_connections!(map_id)
  end

  defp sync(map_id, holes) do
    WandererApp.Cache.put(:thera_data_fetcher, holes)
    assert TheraImpl.sync(map_id) == :ok
  end

  defp switch(map_id, value),
    do: WandererApp.Map.update_map(map_id, %{options: %{"map_thera" => value}})

  defp by_hand(map_id, solar_system_id) do
    system = Factory.create_map_system(map_id, %{solar_system_id: solar_system_id})
    WandererApp.Map.add_system(map_id, system)

    {:ok, connection} =
      WandererApp.MapConnectionRepo.create(%{
        map_id: map_id,
        solar_system_source: solar_system_id,
        solar_system_target: @thera,
        type: 0
      })

    WandererApp.Map.add_connection(map_id, connection)
  end

  defp connected(map_id) do
    map_id
    |> WandererApp.Map.list_connections!()
    |> Enum.flat_map(&[&1.solar_system_source, &1.solar_system_target])
    |> Enum.reject(&(&1 == @thera))
    |> Enum.sort()
  end

  defp on_map?(map_id, solar_system_id) do
    not is_nil(
      WandererApp.Map.find_system_by_location(map_id, %{solar_system_id: solar_system_id})
    )
  end

  defp hole(id, solar_system_id, attrs \\ []) do
    Map.merge(
      %{
        scout_id: id,
        source_solar_system_id: solar_system_id,
        destination_solar_system_id: @thera,
        signature: "ABC-123",
        far_signature: "DEF-456",
        wormhole_type: "B449",
        max_ship_size: "large",
        remaining_hours: 10
      },
      Map.new(attrs)
    )
  end

  defp static_info(id, name, system_class),
    do: %{solar_system_id: id, solar_system_name: name, system_class: system_class}
end
